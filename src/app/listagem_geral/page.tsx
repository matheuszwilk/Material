// src/app/audits/page.tsx
import { pool } from '@/src/services/database/db';
import { ListagemGeral } from '@/src/models/listagem_geral';
import ListagemGeralView from '@/src/components/ListagemGeralView';

export default async function getListagemGeral() {
  console.log("entrou no metodo getListagemGeral");
    
  try {
    const query = 
    `with bom_start as(
      select
      b.organizacao,
      b.modelo,
      b.item_patrulha,
      b.parent,
      b.item,
      b.nivel,
      b.descricao,
      b.fqu as qpa_before,
      b.supply_type,
      b.date_start as date_bom_before,
      b.p02,b.p03,b.p04
      from mps_bom_supplier_start b
      ),

      bom_supplier as (
      select
      s.organizacao,
      s.modelo,
      s.item,
      s.parent,
      s.nivel,
      s.descricao,
      s.fqu as qpa_after,
      s.supply_type,
      s.p02,s.p03,s.p04
      from mps_explosion_package_supplier s
     
      ),

listagem_basica as(
      select
      row_number() over() as id,
      b.organizacao,
      string_agg(distinct left(b.modelo,6),'/') as modelo,
      b.item_patrulha,
      string_agg(distinct b.parent,'/') as parent,
      b.item,
      string_agg(distinct b.nivel,'/') as nivel,
      b.descricao,
      b.supply_type,
      b.date_bom_before,
      b.qpa_before,
      s.qpa_after
      from bom_start b

      left join bom_supplier s
      on b.organizacao=s.organizacao
      and b.modelo = s.modelo
      and b.parent = s.parent
      and b.item = s.item
      and b.p02=s.p02
	    and b.p03=s.p03

      group by
      b.organizacao,
      b.item_patrulha,
      b.item,
      b.descricao,
      b.supply_type,
      b.date_bom_before,
      b.qpa_before,
	  s.qpa_after

      order by 
      b.organizacao,
      b.item_patrulha
      ),

mps_price_base AS (
    SELECT DISTINCT ON(p.organizacao,p.item,p.currency_local)
        case when p.organizacao='CNX'then 'NW7'
			 when p.organizacao='CNJ'then 'NW8'
			 when p.organizacao='CNT'then 'NWQ'
			 else 'CHECK' end as organizacao,
        p.item,
		p.currency_local,
		
        replace(p.price_unit,',','.')::numeric as price_unit_after,
        replace(p.start_date, '.', '-')::date AS date_after,
        p.date_update as date_update_after
        
        
    FROM mps_price p
    WHERE p.organizacao NOT IN ('Org Code')
	ORDER BY p.organizacao,p.item,p.currency_local, p.start_date desc
),
mps_price_before as(
select
        case when b.organizacao='CNX'then 'NW7'
			 when b.organizacao='CNJ'then 'NW8'
			 when b.organizacao='CNT'then 'NWQ'
			 else 'CHECK' end as organizacao,
b.item,
b.currency_local,
replace(b.price_unit,',','.')::numeric as price_unit_before,
replace(b.start_date, '.', '-')::date AS date_before,
b.date_update as date_update_before
from mps_price_start b
),
mps_price_consolidado as(
select 
a.organizacao,
a.item,
a.currency_local,
b.price_unit_before,
a.price_unit_after,
b.date_before,
a.date_after,
a.date_update_after

from mps_price_base a
left join mps_price_before b
on a.organizacao = b.organizacao
and a.item = b.item
and a.currency_local = b.currency_local
)


	  
      select a.*,
      p.qty_antes as qty_before_assy,
      p.qty_depois as qty_after_assy,
	  (coalesce(r.price_unit_before,0) / coalesce(conv.factor_convert,1))  as price_before,
	  (coalesce(r.price_unit_after,0) / coalesce(conv.factor_convert,1)) as price_after,
	 

	  coalesce(a.qpa_before::numeric,0) * coalesce(r.price_unit_before::numeric,0) as amt_unit_before,
	  coalesce(a.qpa_after::numeric,0)  * coalesce(r.price_unit_after::numeric,0) as amt_unit_after,
	  r.date_before,
	  r.date_after,
	  
      
      p.data_patrulha,
      p.comments as comments_patrulha,
      p.status as status_patrulha,
      v.data_mov as data_viabilidade,
      v.comments as comments_viabilidade,
      v.status as status_viabilidade


      from listagem_basica a
      left join mps_patrulha p
      on a.organizacao = p.organizacao
      and a.item_patrulha = p.item

      left join mps_viabilidade v
      on a.organizacao = v.organizacao
      and a.item_patrulha = v.item

	  left join mps_price_consolidado r
	  on a.organizacao = r.organizacao
    and a.item = r.item

    left join mps_currency_convert conv
	  on r.currency_local = conv.currency_local

    order by a.organizacao,a.item_patrulha,a.parent,a.item
    
    `;
    
    
    
    
    const result = await pool.query(query);
    console.log(result);
    // Converte os dados do PostgreSQL para um formato JSON plano que o Client Component aceita
    const dados: ListagemGeral[] = result.rows.map(row => {
      // Garante a conversão da data vinda do banco para string 'yyyy-mm-dd'
      
    const formatarData = (dataOriginal: any) => {
    if (!dataOriginal) return '';
    const d = new Date(dataOriginal);
    return !isNaN(d.getTime()) ? d.toISOString().substring(0, 10) : '';
  };  
      
 
      return {
        id: row.id,
        organizacao: row.organizacao,
        modelo: row.modelo,
        item_patrulha: row.item_patrulha,
        parent: row.parent,
        item: row.item,
        nivel: row.nivel,
        descricao: row.descricao,
        planner: row.planner,
        qty_before_assy: Number(row.qty_before_assy),
        qty_after_assy: Number(row.qty_after_assy),
        date_bom_before: formatarData(row.date_bom_before),
        qpa_before: Number(row.qpa_before),
        qpa_after:  Number(row.qpa_before),
        price_before:  Number(row.price_before),
        price_after:  Number(row.price_after),
        amt_unit_before:  Number(row.amt_unit_before),
        amt_unit_after:  Number(row.amt_unit_after),


   
        // Sobrescreve a propriedade como string pura no formato yyyy-mm-dd
        data_patrulha: formatarData(row.data_patrulha), 
        comments_patrulha: row.comments_patrulha,
        status_patrulha: row.status_patrulha,
        data_viabilidade: formatarData(row.data_viabilidade), 
        comments_viabilidade: row.comments_viabilidade,
        status_viabilidade: row.status_viabilidade
        
        
      } as unknown as ListagemGeral; // Força a tipagem para o seu modelo
    });

    return <ListagemGeralView initialData={dados} />;
  } catch (error) {
    console.error("❌ Erro fatal ao carregar auditorias da página:", error);
    return (
      <div className="p-6 rounded-xl border border-status-error/30 bg-status-error/10 text-status-error uppercase font-mono text-xs">
        Erro ao carregar dados do banco de dados. Verifique o terminal.
      </div>
    );
  }
}
