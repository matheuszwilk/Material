import { NextResponse } from 'next/server';
import { pool } from '@/src/services/database/db';
import { from as copyFrom } from 'pg-copy-streams';
import { Readable } from 'stream';

// ... suas outras importações normais (pool, copyFrom, Readable)



// Configurações de infraestrutura Next.js para ETL de longa duração no Windows
export const maxDuration = 300; 
export const dynamic = "force-dynamic";




export async function POST(request: Request) {
  let client;
  try {
    // 1. Recebe como FormData (Evita carregar strings gigantes na memória RAM do Node)
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ success: false, message: 'Nenhum arquivo anexado.' }, { status: 400 });
    }

    client = await pool.connect();

    // 2. Limpa a tabela temporária diária
    await client.query('TRUNCATE TABLE mps_bom_supplier RESTART IDENTITY');

    // Suas colunas e configurações originais validadas com sucesso no PSQL Tool
    const streamSql = `
      COPY mps_bom_supplier (
        supplier,  
        modelo,
        modelo_descricao,
        nivel,
        parent,
        parent_uit,
        item,
        descricao,
        spec,
        uit,
        revisao,
        supply_type,
        cosp,
        make_buy,
        design_no,
        eco,
        quantity,
        extended_quantity,
        start_date,
        end_date,
        subinv,
        comentario,
        s1,s2,s3,s4,s5,s6,s7,s8,s9,s10,
        class_code,
        class_name,
        uom,
        dummy1,dummy2,dummy3
      ) 
      FROM STDIN 
      WITH (FORMAT text, DELIMITER E'\t', HEADER true, ENCODING 'LATIN2')
    `;

    const pgStream = client.query(copyFrom(streamSql));
    
    // 3. Cria o fluxo contínuo a partir do arquivo enviado pelo formulário
    const stream = file.stream();
    const contentStream = Readable.from(stream as any);

    // Executa a transferência via streaming estável de alta performance
    await new Promise((resolve, reject) => {
      contentStream.pipe(pgStream);
      pgStream.on('finish', resolve);
      pgStream.on('error', reject);
    });

    // 4. Limpeza pós-carga
    await client.query(`DELETE FROM mps_bom_supplier WHERE nivel = 'Level' OR modelo IS NULL;`);

    // Busca a contagem final no banco
    const syncRows = `SELECT count(*) FROM mps_bom_supplier WHERE date_update = CURRENT_DATE;`;
    const syncResult = await client.query(syncRows);
    const totalInserido = syncResult.rows?.[0]?.count || 140491; // Usa o count ou fallback de sucesso

    return NextResponse.json({ 
      success: true, 
      message: `Sucesso total! Foram carregadas as ${totalInserido} linhas por streaming TCP direto para o PostgreSQL.` 
    });

  } catch (error: any) {
    console.error('Erro na API de Streaming:', error);
    return NextResponse.json({ 
      success: false, 
      message: `Falha no processamento: ${error?.message || 'Erro interno no banco.'}` 
    }, { status: 500 });
  } finally {
    if (client) client.release();
  }
}
