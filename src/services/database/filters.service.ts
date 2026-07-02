import { query } from '@/src/services/database/db';

export interface FilterData {
  id: number;
  group_name: string;
  label: string;
  value: string;
  is_active: boolean;
}

/**
 * Retorna todos os filtros ativos de um determinado grupo.
 * Exemplo: getFiltersByGroup('status_auditoria')
 */
export async function getFiltersByGroup(groupName: string): Promise<FilterData[]> {
  const sql = `
    SELECT id, group_name, label, value, is_active 
    FROM filter_data 
    WHERE group_name = $1 AND is_active = true
    ORDER BY label ASC
  `;

  const { rows } = await query(sql, [groupName]);
  return rows;
}

/**
 * Cria ou insere um novo dado de filtro manualmente
 */
export async function createFilter(data: Omit<FilterData, 'id' | 'is_active'>): Promise<FilterData> {
  const sql = `
    INSERT INTO filter_data (group_name, label, value)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  const { rows } = await query(sql, [data.group_name, data.label, data.value]);
  return rows[0];
}
