import { Pool as PgPool } from 'pg';
import { from as copyFrom } from 'pg-copy-streams';
import mysql from 'mysql2';
import { Transform } from 'stream';

// 1. Configuração do pool conectando via DATABASE_URL
const pgPool = new PgPool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  // Descomente o bloco abaixo caso seu PostgreSQL em nuvem exija conexão segura SSL
  /*
  ssl: {
    rejectUnauthorized: false
  }
  */
});

// Configuração de conexão do MariaDB
const mariadbConfig = {
  uri: process.env.MARIADB_URL,
};

/**
 * Executa o streaming de dados de performance extrema do MariaDB para o PostgreSQL (BOM_BEN)
 * @returns Quantidade total de registros transferidos
 */
export async function syncBomBenStreaming(): Promise<number> {
  const inicio = Date.now();
  const pgClient = await pgPool.connect();
  const mariaConnection = mysql.createConnection(mariadbConfig);
  let contadorLinhas = 0;

  try {
    // Inicia a transação no PostgreSQL
    await pgClient.query('BEGIN');

    // Limpa e rotaciona as tabelas do PostgreSQL
    await pgClient.query('TRUNCATE TABLE bom_ben_before RESTART IDENTITY;');
    await pgClient.query(`
      INSERT INTO bom_ben_before (
        organizacao, modelo, parent, item, nivel, seq, uit, supply_type, fqu,
        descricao, spec, uom, substitute, class_code, status_item, last_update_ben, transfer_date
      )
      SELECT organizacao, modelo, parent, item, nivel, seq, uit, supply_type, fqu,
             descricao, spec, uom, substitute, class_code, status_item, last_update_ben, transfer_date
      FROM bom_ben;
    `);
    await pgClient.query('TRUNCATE TABLE bom_ben RESTART IDENTITY;');

    // 2. Configura o canal de escrita do PostgreSQL (Ordem das colunas na tabela de DESTINO)
    const sqlCopy = `
      COPY bom_ben (
        organizacao, modelo, parent, item, nivel, seq, uit, supply_type, fqu,
        descricao, spec, uom, substitute, class_code, status_item, last_update_ben, transfer_date
      ) FROM STDIN
    `;
    const pgStream = pgClient.query(copyFrom(sqlCopy));
    
    // 3. Query original calibrada com as regras de negócio e aliases corretos para o MariaDB
    const queryMariaDB = `
      SELECT 
        b.organization_code as organizacao,
        b.model_suffix as modelo,
        b.parent_part_no as parent,
        b.child_part_no as item,
        b.plan_lvl as nivel,
        b.order_by_seq as seq,
        b.item_type as uit,
        b.wip_supply_type as supply_type,
        b.component_quantity as fqu,
        b.child_part_no_desc as descricao,
        b.child_part_no_spec as spec,
        b.item_uom as uom,
        b.substitute_components as substitute,
        b.class_code as class_code,
        b.child_item_status as status_item,
        b.last_update_date as last_update_ben,
        b.transfer_date as transfer_date
      FROM lge_if.lge_vessel_ben_bom_if b
      WHERE date(b.last_update_date) = (
        SELECT max(date(last_update_date)) FROM lge_if.lge_vessel_ben_bom_if
      )
      AND b.organization_code NOT IN('NW2','NW5','NWF','NWG')
      AND b.organization_code IS NOT NULL
      AND b.model_suffix IS NOT NULL
      ORDER BY b.organization_code, b.model_suffix, b.last_update_date, b.order_by_seq
    `;

    const mariaStream = mariaConnection.query(queryMariaDB).stream();

    // 4. Transformador de Objeto para Texto mapeado na ordem EXATA que o COPY espera
        // 4. Transformador de Objeto para Texto mapeado na ordem EXATA que o COPY espera
    const transformadorCSV = new Transform({
      objectMode: true,
      transform(row, encoding, callback) {
        contadorLinhas++;
        
        // Função limpar atualizada e inteligente para tratar Objetos Date do JavaScript
        const limpar = (v: any) => {
          if (v === null || v === undefined) return '';
          
          // Se for um objeto Date do JavaScript, converte para o formato ISO aceito pelo Postgres (YYYY-MM-DD HH:mm:ss)
          if (v instanceof Date) {
            return v.toISOString().replace('T', ' ').substring(0, 19);
          }
          
          return String(v).replace(/\t|\n/g, ' ');
        };

        const linhaTabulada = [
          limpar(row.organizacao),       // destino: organizacao
          limpar(row.modelo),            // destino: modelo
          limpar(row.parent),            // destino: parent
          limpar(row.item),              // destino: item
          limpar(row.nivel),             // destino: nivel
          limpar(row.seq),               // destino: seq
          limpar(row.uit),               // destino: uit
          limpar(row.supply_type),       // destino: supply_type
          limpar(row.fqu),               // destino: fqu
          limpar(row.descricao),         // destino: descricao
          limpar(row.spec),              // destino: spec
          limpar(row.uom),               // destino: uom
          limpar(row.substitute),        // destino: substitute
          limpar(row.class_code),        // destino: class_code
          limpar(row.status_item),       // destino: status_item
          limpar(row.last_update_ben),   // destino: last_update_ben (Agora formatado como ISO string)
          limpar(row.transfer_date)      // destino: transfer_date (Agora formatado como ISO string)
        ].join('\t') + '\n';

        callback(null, Buffer.from(linhaTabulada, 'utf-8'));
      }
    });


    // 5. Executa a engrenagem de Pipeline via Streams do Node.js
    await new Promise<void>((resolve, reject) => {
      mariaStream.pipe(transformadorCSV).pipe(pgStream);
      pgStream.on('finish', () => resolve());
      pgStream.on('error', reject);
      mariaStream.on('error', reject);
      transformadorCSV.on('error', reject);
    });

    // Calcula duração e salva o log de SUCESSO no banco
    const duracao = (Date.now() - inicio) / 1000;
    await pgClient.query(
      `INSERT INTO sys_sync_logs (records_processed, duration_seconds, status) VALUES ($1, $2, $3)`,
      [contadorLinhas, duracao, 'SUCCESS']
    );

    // Efetiva a transação
    await pgClient.query('COMMIT');
    console.log(`[Sync] Concluído com sucesso. ${contadorLinhas} linhas processadas.`);
    
    return contadorLinhas;

  } catch (error: any) {
    // Desfaz as operações pendentes em caso de falha catastrófica
    await pgClient.query('ROLLBACK');
    
    // Grava o log de FALHA de forma independente (usando o pool para ignorar o rollback acima)
    const duracaoFalha = (Date.now() - inicio) / 1000;
    try {
      await pgPool.query(
        `INSERT INTO sys_sync_logs (records_processed, duration_seconds, status, error_message) VALUES ($1, $2, $3, $4)`,
        [contadorLinhas, duracaoFalha, 'FAILURE', error.message || 'Erro de execução do pipeline streaming']
      );
    } catch (logErr) {
      console.error('Erro de gravação interna do log de erro:', logErr);
    }

    throw error;
  } finally {
    // Libera as conexões com segurança
    mariaConnection.end();
    pgClient.release();
  }
}

/**
 * Função para buscar os logs históricos recentes na UI do Admin
 */
export async function getLatestSyncLogs(limit = 5) {
  const result = await pgPool.query(
    `SELECT id, TO_CHAR(event_date, 'YYYY-MM-DD HH24:MI:SS') as date_formatted, 
            records_processed, duration_seconds, status, error_message 
     FROM sys_sync_logs 
     ORDER BY event_date DESC 
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}
