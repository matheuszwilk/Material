"use server"

import { pool } from '@/src/services/database/db'; 
import { revalidatePath } from 'next/cache';

export async function updateViability(data: {
  id: number,
  wo: string,
  etd:string,
  qty_shipment: string,
  po: string,
  bl: string,
  cntr: string,
  eco: string,
  eco_apply: string,
  data_mov:string,

  comments: string,
  status:  string, 
  supplierName: string
}) {
  try {
    // Como obs e status são arrays (text[]), usamos array_append para os dois.
    // O CASE WHEN garante que se a linha estiver corrompida ou nula, ela vire um array limpo '{}'::text[] antes do append.
    const query = `
      UPDATE mps_viabilidade 
      SET         
        wo=            $1,
        etd=           $2,
        qty_shipment=  $3,
        po=            $4,
        bl=            $5,
        cntr=          $6,
        eco=           $7,
        eco_apply=     $8,
        status=        $9,
        data_mov =     $10,
        comments =     $11
      /*comments = array_append(
          CASE 
            WHEN comments IS NULL OR cardinality(comments) IS NULL THEN '{}'::text[]
            ELSE comments 
          END, 
                     $11
        )
      */

      WHERE id =     $12
    `;

    
    await pool.query(query, [
      data.wo,            //$1,
      data.etd,           //$2,
      data.qty_shipment,  //$3,
      data.po,            //$4,
      data.bl,            //$5,
      data.cntr,          //$6,
      data.eco,           //$7,
      data.eco_apply,     //$8,
      data.status,        //$9
      data.data_mov,      //$10
      data.comments,      //$11
      
      
      data.id             //$12
    ]);

    revalidatePath('/viability');
    return { success: true };
  } catch (error) {
    console.error("Erro ao atualizar viabilidade:", error);
    return { success: false, error: "Falha na comunicação com o banco de dados." };
  }
}

export async function resetViabilityFields(id: number, supplierName: string) {
  try {
    const query = `
      UPDATE mps_viabilidade 
      SET 
        eco = '',
        comments ='',
        status = ''
        data_mov = NOW()
      WHERE id = $2
    `;

    const userDisplay = supplierName || 'System Supplier';
    const formattedComment = `[${new Date().toLocaleDateString('pt-BR')}] ${userDisplay}: Dados de viabilidade resetados/limpos.`;

    await pool.query(query, [formattedComment, id]);

    revalidatePath('/viability');
    return { success: true };
  } catch (error) {
    console.error("Erro ao resetar campos de viabilidade:", error);
    return { success: false, error: "Falha ao limpar os dados no banco." };
  }
}
