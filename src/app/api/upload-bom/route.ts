import { NextResponse } from 'next/server';
import { pool } from '@/src/services/database/db';
import { from as copyFrom } from 'pg-copy-streams';
import { Readable } from 'stream';

export async function POST(request: Request) {
  let client;
  try {
    const textContent = await request.text();
    if (!textContent) {
      return NextResponse.json({ success: false, message: 'Arquivo vazio.' }, { status: 400 });
    }

    client = await pool.connect();

    // 1. Limpa a tabela temporária diária
    await client.query('TRUNCATE TABLE mps_bom_supplier RESTART IDENTITY');

    // 2. MAPEAMENTO CORRETO: 26 colunas na ordem idêntica ao cabeçalho do arquivo.
    // O Postgres vai associar as colunas do TXT diretamente com as colunas da sua tabela.
    // Certifique-se de que a tabela mps_price possui exatamente essas colunas "dummy" criadas.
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
        WITH (
          FORMAT text, DELIMITER E'\t', 
          HEADER true, 
          ENCODING 'LATIN2'
          
        )

    `;

    const pgStream = client.query(copyFrom(streamSql));
    const contentStream = Readable.from(textContent);

    // Executa a transferência via streaming estável
    await new Promise((resolve, reject) => {
      contentStream.pipe(pgStream);
      pgStream.on('finish', resolve);
      pgStream.on('error', reject);
    });

    // 3. Limpeza pós-carga (remove cabeçalhos clonados ou sujeiras)
    await client.query(`DELETE FROM mps_bom_supplier WHERE nivel = 'Level' OR modelo IS NULL;`);


    const syncRows=`select count(*) from mps_bom_supplier where date_update = current_date;`;
    const syncResult = await client.query(syncRows);
    
    return NextResponse.json({ 
      success: true, 
      message: `Sucesso total! Foram carregadas as ~500k linhas por streaming. ${syncResult.rowCount} novos registros na mps_bom_supplier.` 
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
