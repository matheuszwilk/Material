
import { pool } from '@/src/services/database/db';
import { Viabilidade } from '@/src/models/viabilidade';
import ViabilityView from '@/src/components/ViabilityView';

export default async function ViabilityPage() {
  try {
    const query = `
                    SELECT   
                    v.id, v.organizacao, v.item,v.eco, v.supplier, v.comments, v.status, v.data_mov, 
                    v.wo, v.etd, v.qty_shipment, v.po, v.bl, v.cntr,
                    v.eco, v.eco_apply, v.status, v.data_mov, v.comments,
                    
                    p.qty_antes, p.qty_depois, p.foto_antes, p.foto_depois, 
                    p.comments as comment_patrulha, p.data_patrulha, 
                    p.status as status_patrulha 
                    
                    FROM mps_viabilidade v 
                    
                    JOIN mps_patrulha p 
                    ON v.organizacao = p.organizacao 
                    AND v.item = p.item
                    ORDER BY v.id desc,v.organizacao, v.item ASC
                  `
                ;
    const result = await pool.query(query);
    //console.log(result);
    // Converte os dados do PostgreSQL para um formato JSON plano que o Client Component aceita
    const dados: Viabilidade[] = result.rows.map(row => {
      // Garante a conversão da data vinda do banco para string 'yyyy-mm-dd'
      let dataPatrulha = '';
      if (row.data_patrulha) {
        const d = new Date(row.data_patrulha);
        if (!isNaN(d.getTime())) {
          dataPatrulha = d.toISOString().substring(0, 10);
        }
      }


    let dataFormatada = '';
      if (row.data_mov) {
        const d = new Date(row.data_mov);
        if (!isNaN(d.getTime())) {
          dataFormatada = d.toISOString().substring(0, 10);
        }
      }

 const formatarData = (dataOriginal: any) => {
    if (!dataOriginal) return '';
    const d = new Date(dataOriginal);
    return !isNaN(d.getTime()) ? d.toISOString().substring(0, 10) : '';
  };  
      
 



      return {
        id: row.id,
        organizacao: row.organizacao,
        item: row.item,
        descricao: row.descricao,
        supplier: row.supplier,
        qty_antes: row.qty_antes,
        qty_depois: row.qty_depois,
        foto_antes: row.foto_antes,
        foto_depois: row.foto_depois,
        status_patrulha: row.status_patrulha,
        
        wo: row.wo,
        etd:row.etd,
        qty_shipment: row.qty_shipment,
        po: row.po,
        bl: row.bl,
        cntr: row.cntr,
        eco: row.eco,
        eco_apply: row.eco_apply,
        comments: row.comments,
        status: row.status,
        data_mov: formatarData(row.data_mov), 
        
        // Sobrescreve a propriedade como string pura no formato yyyy-mm-dd
        data_patrulha: dataPatrulha,
      } as unknown as Viabilidade; // Força a tipagem para o seu modelo
    });
console.log(dados)
    return <ViabilityView initialData={dados} />;
  } catch (error) {
    console.error("❌ Erro fatal ao carregar auditorias da página:", error);
    return (
      <div className="p-6 rounded-xl border border-status-error/30 bg-status-error/10 text-status-error uppercase font-mono text-xs">
        Erro ao carregar dados do banco de dados. Verifique o terminal.
      </div>
    );
  }
}
