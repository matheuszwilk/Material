import { query } from '@/src/services/database/db';

export interface SelectOption {
  id: number;
  list_name: string;
  label: string;
  value: string;
  sort_order: number;
}

/**
 * Retorna opções formatadas para serem usadas em um componente <select> nativo ou React Select
 */
export async function getSelectOptions(listName: string): Promise<SelectOption[]> {
  const sql = `
    SELECT id, list_name, label, value, sort_order
    FROM select_options
    WHERE list_name = $1
    ORDER BY sort_order ASC, label ASC
  `;

  const { rows } = await query(sql, [listName]);
  return rows;
}
