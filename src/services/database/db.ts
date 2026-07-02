import { Pool } from 'pg';

// Cria um pool de conexões com o PostgreSQL
// Certifique-se de ter a variável DATABASE_URL no seu .env
const pool1 = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Função utilitária para rodar queries manuais.
 * 
 * Exemplo de uso num Server Component do Next.js:
 * 
 * import { query } from '@/lib/db'
 * 
 * const { rows } = await query('SELECT * FROM my_table WHERE id = $1', [1])
 */
export const query = (text: string, params?: any[]) => {
  return pool1.query(text, params);
};

export default pool1;



// Usamos Pool para gerenciar múltiplas conexões de forma eficiente
export const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5435'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  // No Windows corporativo, se o banco exigir SSL:
  // ssl: { rejectUnauthorized: false } 
});

