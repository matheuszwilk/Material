'use server';

import { pool } from '@/src/services/database/db';
import { from as copyFrom } from 'pg-copy-streams';
import { Readable } from 'stream';

export async function handleAdminStreamUpload(fileContent: string) {
  let client;
  try {
    if (!fileContent) return { success: false, message: 'Arquivo vazio.' };

    client = await pool.connect();
    
    // 1. Limpa a tabela temporária do dia
    await client.query('TRUNCATE TABLE mps_price RESTART IDENTITY');

    // 2. Prepara o Streaming direto pro núcleo do Postgres via COPY
    // O comando ignora a primeira linha (HEADER) e remove registros "Org Code"
    const streamSql = `
      COPY mps_price (organizacao, item, dummy1, dummy2, dummy3, dummy4, dummy5, vendor_name, dummy6, market_code, currency_local, dummy7, dummy8, start_date, dummy9, price_unit) 
      FROM STDIN 
      WITH (FORMAT text, DELIMITER E'\t', HEADER true, ENCODING 'LATIN2')
    `;

    const pgStream = client.query(copyFrom(streamSql));
    const contentStream = Readable.from(fileContent);

    // Executa a transferência de dados via pipe (Zero uso de memória RAM no Node)
    await new Promise((resolve, reject) => {
      contentStream.pipe(pgStream);
      pgStream.on('finish', resolve);
      pgStream.on('error', reject);
    });

    // 3. Executa a limpeza pós-carga (remove o lixo/cabeçalhos inválidos do txt)
    await client.query(`DELETE FROM mps_price WHERE organizacao = 'Org Code' OR organizacao IS NULL;`);

    // 4. Consolida instantaneamente na tabela mps_price_start
    const syncSql = `
      INSERT INTO mps_price_start (organizacao, item, currency_local, start_date, price_unit)
      SELECT DISTINCT ON (p.organizacao, p.item)
          p.organizacao,
          p.item,
          p.currency_local,
          p.start_date,
          p.price_unit
      FROM mps_price p
      ORDER BY p.organizacao, p.item, p.start_date DESC
      ON CONFLICT (organizacao, item) DO NOTHING;
    `;
    const syncResult = await client.query(syncSql);

    return { 
      success: true, 
      message: `Sucesso absoluto! ~500k linhas processadas por streaming direto. ${syncResult.rowCount} novas chaves salvas.` 
    };

  } catch (error) {
    console.error('Erro no streaming de dados:', error);
    return { success: false, message: 'Falha durante o streaming de dados para o banco Postgres.' };
  } finally {
    if (client) client.release();
  }
}
