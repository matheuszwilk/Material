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
    await client.query('TRUNCATE TABLE mps_price RESTART IDENTITY');

    // 2. MAPEAMENTO CORRETO: 26 colunas na ordem idêntica ao cabeçalho do arquivo.
    // O Postgres vai associar as colunas do TXT diretamente com as colunas da sua tabela.
    // Certifique-se de que a tabela mps_price possui exatamente essas colunas "dummy" criadas.
    const streamSql = `
      COPY mps_price (
        item,
        
        dummy2,
        
        market_code,
        supplier_code,
        supplier_name,
        
        dummy6,
        dummy7,
        dummy8,
        
        currency_local,
        price_unit,
        
        dummy11,
        dummy12,
        dummy13,
        
        start_date,
        end_date,
        
        dummy16,
        dummy17,
        dummy18,
        dummy19,
        dummy20,
        dummy21,
        dummy22,
        dummy23,
        dummy24,
        dummy25,
        dummy26,
        dummy27,
        dummy28,
        dummy29,
        dummy30,
        dummy31,
        dummy32,
        dummy33,
        dummy34,
        dummy35,
        dummy36,
        dummy37,
        dummy38,
        dummy39,
        dummy40,
        
        organizacao,
        dummy42
        
      ) 
      FROM STDIN 
      WITH (FORMAT text, DELIMITER E'\t', HEADER true, ENCODING 'LATIN2')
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
    await client.query(`DELETE FROM mps_price WHERE organizacao = 'Org Code' OR organizacao IS NULL;`);

    // 4. Executa a consolidação limpa na tabela acumulativa mps_price_start
        // 4. Consolidação Acumulativa Otimizada (Apenas preços preenchidos e válidos)
    const syncSql = `
      INSERT INTO mps_price_start (organizacao, item, currency_local, start_date, price_unit)
      SELECT DISTINCT ON (p.organizacao, p.item, p.currency_local)
          p.organizacao,
          p.item,
          p.currency_local,
          p.start_date,
          p.price_unit
      FROM mps_price p
      WHERE p.organizacao NOT IN ('Org Code')
        -- 🔒 GARANTE QUE O PREÇO NÃO SEJA NULO OU VAZIO
        AND p.price_unit IS NOT NULL 
        AND TRIM(p.price_unit) != ''
        -- Opcional: Descomente a linha abaixo se quiser ignorar também preços iguais a zero (0)
        -- AND COALESCE(NULLIF(REPLACE(p.price_unit, ',', '.'), ''), '0')::numeric > 0
      ORDER BY 
          p.organizacao, 
          p.item, 
          p.currency_local,
          REPLACE(p.start_date, '.', '-')::date DESC
      ON CONFLICT (organizacao, item, currency_local) DO NOTHING;
    `;

    const syncResult = await client.query(syncSql);

    return NextResponse.json({ 
      success: true, 
      message: `Sucesso total! Foram carregadas as ~500k linhas por streaming. ${syncResult.rowCount} novos preços consolidados na mps_price_start.` 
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
