"use server"

import { pool } from '@/src/services/database/db';
import { syncBomBenStreaming } from '@/src/services/database/sync_bom_ben';
import { revalidatePath } from 'next/cache';


export async function getBomExplosionPackage(organizacao: string, item: string) {
  try {
     const query = `
      SELECT 
      organizacao,
      string_agg(distinct left(modelo,6),'/' order by left(modelo,6)) as modelo,
      item_patrulha,
      string_agg(distinct nivel,'/' order by nivel) as nivel,
      string_agg(distinct parent,'/' order by parent) as parent,
      item,
      descricao,
      supply_type,
      string_agg(distinct fqu::text,'/' order by fqu::text) as qpa,
      date_start
      
   
      FROM mps_bom_supplier_start 
      WHERE organizacao = $1 
      AND $2 IN(p02,p03,p04,p05,p06,p07,p08,p09,p10)
      
      GROUP BY organizacao,item_patrulha,item,descricao,supply_type,date_start      
      ORDER BY organizacao,parent,item ASC
    `;
    
    const result = await pool.query(query, [organizacao, item]);
    return { success: true, data: result.rows };
  } catch (error) {
    console.error("Erro ao buscar estrutura BOM:", error);
    return { success: false, error: "Falha ao carregar componentes." };
  }
}





export async function handleRunSyncBom(): Promise<{ success: boolean; message: string }> {
  try {
    // Executa a migração de performance extrema por streaming
    const totalProcessado = await syncBomBenStreaming();
    
    // Atualiza o cache da página após a inserção dos novos dados
    revalidatePath('/bom');
    
    return { 
      success: true, 
      message: `Sincronização concluída com sucesso! ${totalProcessado.toLocaleString('pt-BR')} registros importados.` 
    };
  } catch (error: any) {
    console.error('Erro na Action de sincronização:', error);
    return { 
      success: false, 
      message: `Falha no processamento: ${error.message || 'Erro interno.'}` 
    };
  }
}
