
import { pool } from '@/src/services/database/db';
import { ResumeBase } from '@/src/models/resume_base';
import ResumeView from '@/src/components/ResumeView'

export default async function ResumeBasePage() {
  try {
    const query = `
    with bom_start as(
      select distinct on(b.organizacao,b.item_patrulha,b.parent,b.item)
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
	  order by b.organizacao,b.item_patrulha,b.parent,b.item
	  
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
	    --and b.p02=s.p02
	    --and b.p03=s.p03
	  

      group by
      b.organizacao,
	  b.modelo,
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
	  

--select * from listagem_basica
--where item_patrulha='ABQ30380015';


bom_descricao as(
select distinct 
case when supplier='CNX' then 'NW7'
 	 when supplier='CNJ' then 'NW8'
	 when supplier='CNT' then 'NWQ'
	 else supplier end as organizacao,
	 item,
	 left(descricao,strpos(descricao,',')-1) as descricao
from mps_bom_supplier
),

patrulha_bom as(
select
p.organizacao,
p.item as item_patrulha,
max(p.data_patrulha) as data_patrulha,
max(coalesce(d.descricao,'Not Found')) as descricao,
max(p.status) as status_patrulha,
b.item,
max(coalesce(b.descricao,'Not Found')) as descricao_item,
max(coalesce(b.supply_type,'Not Found')) as supply_type,

sum(b.qpa_before::numeric) as qpa_before,
sum(b.qpa_after::numeric) as qpa_after

from mps_patrulha p
left join listagem_basica b
on p.organizacao = b.organizacao
and p.item = b.item_patrulha

left join bom_descricao d
on p.organizacao = d.organizacao
and p.item = d.item

group by 
p.organizacao,p.item, b.item

),
--select * from patrulha_bom;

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
--b.price_unit_before,
--a.price_unit_after,
b.date_before,
a.date_after,
a.date_update_after,
b.price_unit_before / c.factor_convert as price_unit_before,
a.price_unit_after / c.factor_convert as price_unit_after,
c.factor_convert

from mps_price_base a
left join mps_price_before b
on a.organizacao = b.organizacao
and a.item = b.item
and a.currency_local = b.currency_local

left join mps_currency_convert c
on a.currency_local = c.currency_local


),

resume_base as(
select row_number() over() as id,
a.*,
case when a.status_patrulha in('NOT POSSIBLE','PENDING') then 'MATERIAL'
	 when a.status_patrulha='REQUESTED' or v.status in('OPEN','ANALISYS','APPROVED','REJECTED') then 'SUPPLIER' 	 
	 when a.status_patrulha='REQUESTED' and v.status  is null then 'SUPPLIER'
	 else 'CHECK' end as phase_final,
	 

coalesce(v.status,'OPEN') as status_viabilidade,

price_item.currency_local,
price_item.price_unit_before,
price_item.price_unit_after,
price_item.date_before,
price_item.date_after,

price_patrulha.price_unit_before as price_patrulha_unit_before,
price_patrulha.price_unit_after as price_patrulha_unit_after,
price_patrulha.date_before as price_patrulha_date_before,
price_patrulha.date_after as price_patrulha_date_after,


case when a.qpa_before is distinct from a.qpa_after and
	 ( price_item.price_unit_before is distinct from price_item.price_unit_after or
	   price_patrulha.price_unit_before is distinct from price_patrulha.price_unit_after
	  )	 
	 then 'QPA/PRICE'
	 
	 when a.qpa_before is distinct from a.qpa_after then 'QPA'
	 
	 when 
	 ( price_item.price_unit_before is distinct from price_item.price_unit_after or
	   price_patrulha.price_unit_before is distinct from price_patrulha.price_unit_after
	  )
	 then 'PRICE'
	 
	 else 'NORMAL' end as status_compare,




price_item.factor_convert

from patrulha_bom a
left join mps_price_consolidado price_item
on a.organizacao = price_item.organizacao
and a.item = price_item.item

left join mps_price_consolidado price_patrulha
on a.organizacao = price_patrulha.organizacao
and a.item_patrulha = price_patrulha.item



left join mps_viabilidade v
on a.organizacao = v.organizacao
and a.item_patrulha = v.item


order by a.organizacao, a.item_patrulha, a.item
)

select * from resume_base
order by organizacao,item_patrulha;

`
                ;
    const result = await pool.query(query);
    //console.log(result);
    // Converte os dados do PostgreSQL para um formato JSON plano que o Client Component aceita
   // Converte os dados do PostgreSQL garantindo os nomes exatos do SELECT
   const dados: ResumeBase[] = result.rows.map(row => {
    // Garante a conversão da data vinda do banco para string 'yyyy-mm-dd'
      const formatarData = (dataOriginal: any) => {
      if (!dataOriginal) return '';
      const d = new Date(dataOriginal);
      return !isNaN(d.getTime()) ? d.toISOString().substring(0, 10) : '';
    };  


      return {
        id: row.id,
        organizacao: row.organizacao,
        item_patrulha: row.item_patrulha,
        descricao: row.descricao,
        data_patrulha: formatarData(row.data_patrulha),

        item: row.item,
        descricao_item: row.descricao_item,
        supply_type: row.supply_type,
        qpa_before: Number(row.qpa_before || 0),
        qpa_after: Number(row.qpa_after || 0),
        price_unit_before: Number(row.price_unit_before || 0),
        price_unit_after: Number(row.price_unit_after || 0),
        
        price_patrulha_unit_before: Number(row.price_patrulha_unit_before || 0),
        price_patrulha_unit_after: Number(row.price_patrulha_unit_after || 0),
        
        status_patrulha: row.status_patrulha,
        status_viabilidade: row.status_viabilidade,
        currency_local: row.currency_local,
        phase_final: row.phase_final,
        status_compare: row.status_compare
      } as unknown as ResumeBase;
    });

    // Esse log no terminal do VS Code deve mostrar as linhas com valores agora!
    console.log("Linhas carregadas do banco de ResumeBasePage:", dados.length); 
    //console.log(dados); 
    return <ResumeView initialData={dados}  />;
  } 
    catch (error) {
    console.error("❌ Erro fatal ao carregar auditorias da página:", error);
    return (
      <div className="p-6 rounded-xl border border-status-error/30 bg-status-error/10 text-status-error uppercase font-mono text-xs">
        Erro ao carregar dados do banco de dados. Verifique o terminal.
      </div>
    );
  }
}


async function NAO_USAR_ResumePage() {
  try {
    const query = `
        with bom_start as(
        select 
        b.organizacao,
        b.item_patrulha,
        
        b.item,
        max(b.fqu::numeric) as qpa,
        string_agg(distinct left(b.modelo,7),'/') as models,
        string_agg(distinct b.parent,'/') as parents,
        string_agg(distinct b.nivel,'/') as niveis,
        string_agg(distinct b.fqu,'/') as qpas,
        string_agg(distinct b.supply_type,'/') as supply_types
        from mps_bom_supplier_start b
        where modelo not in('Top Item')
        group by
        b.organizacao,b.item_patrulha,b.item

        ),
        --select * from bom_start where item='53402025' and organizacao='NW7';

        bom_descricao as(
        select distinct 
        case when supplier='CNX' then 'NW7'
          when supplier='CNJ' then 'NW8'
          when supplier='CNT' then 'NWQ'
          else supplier end as organizacao,
          item,
          left(descricao,strpos(descricao,',')-1) as descricao
        from mps_bom_supplier
        ),

        patrulha_bom as(
        select
        p.organizacao,
        p.item as item_patrulha,
        max(p.data_patrulha) as data_patrulha,
        coalesce(d.descricao,'Not Found') as descricao,
        p.status as status_patrulha,
        b.item,
        b.qpa

        from mps_patrulha p
        left join bom_start b
        on p.organizacao = b.organizacao
        and p.item = b.item_patrulha

        left join bom_descricao d
        on p.organizacao = d.organizacao
        and p.item = d.item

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
        --b.price_unit_before,
        --a.price_unit_after,
        b.date_before,
        a.date_after,
        a.date_update_after,
        b.price_unit_before / c.factor_convert as price_unit_before,
        a.price_unit_after / c.factor_convert as price_unit_after,
        c.factor_convert

        from mps_price_base a
        left join mps_price_before b
        on a.organizacao = b.organizacao
        and a.item = b.item
        and a.currency_local = b.currency_local

        left join mps_currency_convert c
        on a.currency_local = c.currency_local


        ),

        resume_base as(
        select a.*,
        case when a.status_patrulha in('NOT POSSIBLE','PENDING') then 'MATERIAL'
          when a.status_patrulha='REQUESTED' or v.status in('OPEN','ANALISYS','APPROVED','REJECTED') then 'SUPPLIER' 	 
          when a.status_patrulha='REQUESTED' and v.status  is null then 'SUPPLIER'
          else 'CHECK' end as phase_final,
          

        coalesce(v.status,'OPEN') as status_viabilidade,

        r.currency_local,
        r.price_unit_before,
        r.price_unit_after,
        r.date_before,
        r.date_after,
        a.qpa * coalesce(r.price_unit_before,0) as amt_unit_before,
        a.qpa * coalesce(r.price_unit_after,0) as amt_unit_after,
        r.factor_convert

        from patrulha_bom a
        left join mps_price_consolidado r
        on a.organizacao = r.organizacao
        and a.item = r.item

        left join mps_viabilidade v
        on a.organizacao = v.organizacao
        and a.item_patrulha = v.item


        order by a.organizacao, a.item_patrulha, a.item
        )

        select row_number() over() as id,
        organizacao,
        item_patrulha,
        data_patrulha,
        descricao,
        status_patrulha,
        status_viabilidade,
        phase_final,
        sum(amt_unit_before)as amt_unit_before,
        sum(amt_unit_before)as amt_unit_after


        from resume_base
        group by
        organizacao,
        item_patrulha,
        descricao,
        status_patrulha,
        status_viabilidade,
        phase_final
        order by organizacao,item_patrulha

    `
                ;
    const result = await pool.query(query);
    //console.log(result);
    // Converte os dados do PostgreSQL para um formato JSON plano que o Client Component aceita
   // Converte os dados do PostgreSQL garantindo os nomes exatos do SELECT
    const dados: ResumeBase[] = result.rows.map(row => {
    // Garante a conversão da data vinda do banco para string 'yyyy-mm-dd'
          const formatarData = (dataOriginal: any) => {
          if (!dataOriginal) return '';
          const d = new Date(dataOriginal);
          return !isNaN(d.getTime()) ? d.toISOString().substring(0, 10) : '';
        };  


      return {
        id: row.id,
        organizacao: row.organizacao,
        item_patrulha: row.item_patrulha,
        descricao: row.descricao,
        data_patrulha: formatarData(row.data_patrulha),
        
        // 🌟 CORREÇÃO AQUI: Mapeando os nomes exatos retornados pelo SQL
        amt_unit_before: Number(row.amt_unit_before || 0),
        amt_unit_after: Number(row.amt_unit_after || 0),
        
        status_patrulha: row.status_patrulha,
        status_viabilidade: row.status_viabilidade,
        phase_final: row.phase_final
      } as unknown as ResumeBase;
    });

    // Esse log no terminal do VS Code deve mostrar as linhas com valores agora!
    console.log("Linhas carregadas do banco de ResumeBase:", dados.length); 
    console.log(dados); 
    
    return <ResumeView initialData={dados}  />;
  } 
    catch (error) {
    console.error("❌ Erro fatal ao carregar auditorias da página:", error);
    return (
      <div className="p-6 rounded-xl border border-status-error/30 bg-status-error/10 text-status-error uppercase font-mono text-xs">
        Erro ao carregar dados do banco de dados. Verifique o terminal.
      </div>
    );
  }
}
