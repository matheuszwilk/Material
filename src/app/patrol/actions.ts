// src/app/audits/actions.ts
'use server';

import { pool } from '@/src/services/database/db';
import { revalidatePath } from 'next/cache';
import { v4 as uuidv4 } from 'uuid';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

// Inicializa o cliente configurado para o MinIO
const s3Client = new S3Client({
  endpoint: process.env.MINIO_ENDPOINT,
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY || '',
    secretAccessKey: process.env.MINIO_SECRET_KEY || '',
  },
  forcePathStyle: true, // Obrigatório para MinIO local
});

const BUCKET_NAME = process.env.MINIO_BUCKET_NAME;

async function saveBase64Image(base64String: string, subfolder: string) {
  if (!base64String.startsWith('data:image')) return base64String;

  // Extrai o conteúdo real do base64
  const base64Data = base64String.replace(/^data:image\/\w+;base64,/, "");
  const buffer = Buffer.from(base64Data, 'base64');
  
  const fileName = `${uuidv4()}.png`;
  
  // No MinIO/S3 usamos barras normais (/) para simular pastas, independente do Windows
  // Antes: const minioKey = `${subfolder}/${fileName}`;
  //const minioKey = `${subfolder}/${fileName}`;
  // Agora: Salva dentro de imgs/antes/... ou imgs/depois/...
  const minioKey = `imgs/${subfolder}/${fileName}`;

  // 1. Prepara o comando de upload para o MinIO
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: minioKey,
    Body: buffer,
    ContentType: 'image/png',
  });

  // 2. Envia o arquivo para o servidor MinIO
  await s3Client.send(command);

  return minioKey; // Retorna a "chave" (caminho relativo) para salvar no banco
}

export async function createPatrulha(formData: FormData) {
  try {
    const rawFotoAntes = JSON.parse(formData.get('foto_antes') as string || '[]');
    const rawFotoDepois = JSON.parse(formData.get('foto_depois') as string || '[]');

    // Salva as imagens no MinIO e obtém os caminhos virtuais
    const pathsAntes = await Promise.all(rawFotoAntes.map((img: string) => saveBase64Image(img, 'antes')));
    const pathsDepois = await Promise.all(rawFotoDepois.map((img: string) => saveBase64Image(img, 'depois')));

    const sql = `
  INSERT INTO mps_patrulha 
    (organizacao, item, qty_antes, qty_depois, foto_antes, foto_depois, data_patrulha, status, comments) 
  VALUES 
    ($1, $2, $3, $4, $5::text[], $6::text[], $7::date, $8, $9)
  ON CONFLICT (organizacao, item) DO NOTHING
`;

    const values = [
      formData.get('organizacao'),
      formData.get('item'),
      Number(formData.get('qty_antes')),
      Number(formData.get('qty_depois')),
      pathsAntes,
      pathsDepois,
      formData.get('data_patrulha'),
      formData.get('status'),
      formData.get('comments')
    ];

    const result = await pool.query(sql, values);

    if (result.rowCount === 0) {
      console.log('Tentativa de inserção duplicada para:', formData.get('organizacao'), formData.get('item'));
      return { 
        success: false, 
        duplicate: true, 
        error: 'Esta combinação de Organização e Item já está cadastrada.' 
      };
    }

    // GATILHOS AUTOMÁTICOS PRESERVADOS
    await syncSingleBomSupplier(formData);
    await syncSingleViability(formData);
    await syncSinglePriceStart(formData);

    revalidatePath('/audits');
    return { success: true };
  } catch (error) {
    console.error('Erro ao processar auditoria:', error);
    return { success: false, error: 'Falha ao salvar arquivos ou banco de dados.' };
  }
}

export async function updatePatrulha(formData: FormData) {
  console.log("=== ENTROU NA ACTION UPDATE ===");
  
  try {
    const id = formData.get('id');
    if (!id) return { success: false, error: "ID não localizado para edição." };

    const rawFotoAntes = JSON.parse(formData.get('foto_antes') as string || '[]');
    const rawFotoDepois = JSON.parse(formData.get('foto_depois') as string || '[]');

    const processImages = async (imageList: string[], folder: string) => {
      const validImages = imageList.filter(Boolean) as string[];
      return await Promise.all(
        validImages.map(async (img) => {
          if (img.startsWith('data:image')) {
            // Se for Base64, faz o upload de uma nova foto para o MinIO
            return await saveBase64Image(img, folder);
          }
          // Se já for um caminho relativo (Ex: antes/uuid.png), mantém
          return img;
        })
      );
    };

    const pathsAntes = await processImages(rawFotoAntes, 'antes');
    const pathsDepois = await processImages(rawFotoDepois, 'depois');

    const sql = `
      UPDATE mps_patrulha 
      SET 
        organizacao = $1, 
        item = $2, 
        qty_antes = $3, 
        qty_depois = $4, 
        foto_antes = $5::text[], 
        foto_depois = $6::text[], 
        data_patrulha = $7::date, 
        status = $8,
        comments=$9
      WHERE id = $10
    `;

    const values = [
      formData.get('organizacao'),
      formData.get('item'),
      Number(formData.get('qty_antes')),
      Number(formData.get('qty_depois')),
      pathsAntes,
      pathsDepois,
      formData.get('data_patrulha'),
      formData.get('status'),
      formData.get('comments'),
      id
    ];

    await pool.query(sql, values);

    // GATILHOS AUTOMÁTICOS PRESERVADOS
    await syncSingleBomSupplier(formData);
    await syncSingleViability(formData);
    await syncSinglePriceStart(formData);

    revalidatePath('/audits');
    return { success: true };
  } catch (error) {
    console.error('Erro na atualização:', error);
    return { success: false, error: 'Falha ao sincronizar dados e imagens.' };
  }
}

export async function deletePatrulha(id: string) {
  try {
    // 1. Buscar os caminhos das imagens antes de deletar o registro
    const result = await pool.query(
      'SELECT foto_antes, foto_depois FROM mps_patrulha WHERE id = $1',
      [id]
    );

    if (result.rows.length > 0) {
      const { foto_antes, foto_depois } = result.rows[0];
      const allPhotos = [...(foto_antes || []), ...(foto_depois || [])];

      // 2. Deleta cada arquivo armazenado no MinIO
      for (const photoPath of allPhotos) {
        try {
          // Ajusta possíveis contra-barras antigas salvas no Windows para o formato S3
          const cleanKey = photoPath.replace(/\\/g, '/');

          const command = new DeleteObjectCommand({
            Bucket: BUCKET_NAME,
            //Key: cleanKey,
            Key: `imgs/${cleanKey}`, // Adiciona o prefixo da pasta na remoção
          });

          await s3Client.send(command);
        } catch (err) {
          console.warn(`Arquivo não encontrado para deletar no MinIO: ${photoPath}`);
        }
      }
    }

    // 3. Deletar o registro no banco
    await pool.query('DELETE FROM mps_patrulha WHERE id = $1', [id]);

    revalidatePath('/audits');
    return { success: true };
  } catch (error) {
    console.error('Erro ao excluir:', error);
    return { success: false, error: 'Falha ao excluir registro.' };
  }
}

// O restante do arquivo contendo os métodos sync permanece igual abaixo...


export async function syncSingleBomSupplier(formData: FormData) {
  try {
    const organizacao = formData.get('organizacao');
    const item = formData.get('item');
    const data_patrulha = formData.get('data_patrulha');

    // ADICIONE ESTE LOG PARA CONFERIR OS TIPOS E VALORES:
    console.log("-> Dados recebidos para Sincronização:", { organizacao, item,data_patrulha });

    // Validação básica dos campos obrigatórios
    if (!organizacao || !item) {
      return { 
        success: false, 
        error: "Organização e Item são obrigatórios para a sincronização." 
      };
    }

    // Query otimizada filtrando especificamente o input do usuário
    const sql = `
      INSERT INTO mps_bom_supplier_start (
        organizacao, 
        item_patrulha,  date_start, 
        modelo, parent, item, nivel, descricao, 
        fqu, supply_type, class_code, 
        p02, p03, p04, p05, p06, p07, p08, p09, p10, p11, p12
      )
      SELECT 
        e.organizacao, 
        p.item AS item_patrulha, 
        p.data_patrulha,
        e.modelo, e.parent, e.item, e.nivel, e.descricao, e.fqu, e.supply_type, e.class_code,
        e.p02, e.p03, e.p04, e.p05, e.p06, e.p07, e.p08, e.p09, e.p10, e.p11, e.p12
      FROM mps_explosion_package_supplier e
      JOIN mps_patrulha p 
        ON e.organizacao = p.organizacao 
       AND p.item IN (e.p02, e.p03, e.p04, e.p05, e.p06, e.p07, e.p08, e.p09, e.p10)
      LEFT JOIN mps_bom_supplier_start dest 
        ON dest.organizacao = p.organizacao 
       AND dest.item_patrulha = p.item
      WHERE dest.organizacao IS NULL
        AND p.organizacao = $1  -- Filtro de performance 1
        AND p.item = $2         -- Filtro de performance 2
    `;

    const values = [organizacao, item];

    // Executa a inserção diretamente no banco
    const result = await pool.query(sql, values);
    
    // Atualiza o cache da página se necessário
    revalidatePath('/audits'); 

    return { 
      success: true, 
      insertedCount: result.rowCount // Retorna 1 se inseriu, ou 0 se já existia
    };

  } catch (error) {
    console.error('Erro na sincronização individual da BOM:', error);
    return { success: false, error: 'Falha ao processar e salvar os registros da BOM.' };
  }
}

export async function syncSingleViability(formData: FormData) {
  try {
    const organizacao = formData.get('organizacao');
    const item = formData.get('item');
    const data_patrulha = formData.get('data_patrulha');

    // ADICIONE ESTE LOG PARA CONFERIR OS TIPOS E VALORES:
    console.log("-> Dados recebidos para Sincronização para MPS_VIABILITY:", { organizacao, item,data_patrulha });

    // Validação básica dos campos obrigatórios
    if (!organizacao || !item) {
      return { 
        success: false, 
        error: "Organização e Item são obrigatórios para a sincronização." 
      };
    }

    // Query otimizada filtrando especificamente o input do usuário
    const sql = `
      INSERT INTO mps_viabilidade (
        organizacao, item, comments_patrulha, data_mov
      )
      SELECT 
        p.organizacao, 
        p.item, 
        p.comments,
        p.data_patrulha
      FROM mps_patrulha p 
	  
      LEFT JOIN mps_viabilidade dest 
      ON p.organizacao=dest.organizacao 
      AND p.item = dest.item
	   
      WHERE dest.organizacao IS NULL
      AND p.organizacao = $1  -- Filtro de performance 1
      AND p.item = $2         -- Filtro de performance 2
    `;

    const values = [organizacao, item];

    // Executa a inserção diretamente no banco
    const result = await pool.query(sql, values);
    
    // Atualiza o cache da página se necessário
    revalidatePath('/patrol'); 

    return { 
      success: true, 
      insertedCount: result.rowCount // Retorna 1 se inseriu, ou 0 se já existia
    };

  } catch (error) {
    console.error('Erro na sincronização individual de MPS_VIABILITY:', error);
    return { success: false, error: 'Falha ao processar e salvar os registros da MPS_VIABILITY.' };
  }
}


export async function syncSinglePriceStart(formData: FormData) {
  try {
    const organizacao = formData.get('organizacao');
    const item = formData.get('item');
    const data_patrulha = formData.get('data_patrulha');

    // ADICIONE ESTE LOG PARA CONFERIR OS TIPOS E VALORES:
    console.log("-> Dados recebidos para Sincronização para MPS_PRICE_START:", { organizacao, item,data_patrulha });

    // Validação básica dos campos obrigatórios
    if (!organizacao || !item) {
      return { 
        success: false, 
        error: "Organização e Item são obrigatórios para a sincronização." 
      };
    }

    // Query otimizada filtrando especificamente o input do usuário
    const sql = `
      INSERT INTO mps_price_start (
        organizacao, item, currency_local, start_date, price_unit
      )
    SELECT DISTINCT ON (p.organizacao, p.item)
    p.organizacao,
    p.item,
    p.currency_local,
    p.start_date,
    p.price_unit
    FROM mps_price p
    WHERE p.organizacao NOT IN ('Org Code')

    -- O ORDER BY dita a regra: primeiro agrupa, depois ordena para pegar o topo
    ORDER BY p.organizacao, p.item, p.start_date DESC;

	  
    LEFT JOIN mps_price_start dest 
    ON p.organizacao=dest.organizacao 
    AND p.item = dest.item
	   
    WHERE dest.organizacao IS NULL
    AND p.organizacao = $1  -- Filtro de performance 1
    AND p.item = $2         -- Filtro de performance 2
    `;

    const values = [organizacao, item];

    // Executa a inserção diretamente no banco
    const result = await pool.query(sql, values);
    
    // Atualiza o cache da página se necessário
    revalidatePath('/patrol'); 

    return { 
      success: true, 
      insertedCount: result.rowCount // Retorna 1 se inseriu, ou 0 se já existia
    };

  } catch (error) {
    console.error('Erro na sincronização individual de MPS_PRICE_START:', error);
    return { success: false, error: 'Falha ao processar e salvar os registros da MPS_PRICE_START.' };
  }
}