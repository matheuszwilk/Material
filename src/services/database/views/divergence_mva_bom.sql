WITH bom_base AS (
    SELECT 
        b.organizacao,
        b.modelo,
        b.parent,
        b.parent_uit,
        b.item,
        b.uit,
        b.supply_type,
        replace(b.quantity,',','.')::numeric as fqu,
        replace(b.extended_quantity,',','.')::numeric as qpa,
        b.uom,



		--contagem de ocorrencias da tupla (organizacao,item,supply_type)
		DENSE_RANK() OVER (PARTITION BY organizacao, item ORDER BY supply_type) + 
        DENSE_RANK() OVER (PARTITION BY organizacao, item ORDER BY supply_type DESC) - 1 as qty_supply_distinct,


        --rankeia a qpa
		DENSE_RANK() OVER (
            PARTITION BY b.organizacao, b.item, b.supply_type 
            ORDER BY replace(b.extended_quantity,',','.')::numeric DESC
        ) as ranking

    FROM upload_bom b
    WHERE b.uit <> 'Child UIT'
	AND replace(b.extended_quantity,',','.')::numeric >0
),

bom_item AS(
SELECT *,
    --cra primeiro maior qpa e segundo maior qpa
	MAX(CASE WHEN ranking = 1 THEN qpa END) OVER (PARTITION BY organizacao, item, supply_type) as qpa_1,
    COALESCE(MAX(CASE WHEN ranking = 2 THEN qpa END) OVER (PARTITION BY organizacao, item, supply_type),qpa) as qpa_2,

--verifica se contem cadas decimais
  (qpa % 1 <> 0) as contem_decimal
	
from bom_base		
),

--select * from bom_item where item='0RH1002C622' and organizacao='NW7';

stock_base as(
select distinct organizacao,item,onhand 
from upload_mrpw
),
mva_item as(
	select 
	m.organizacao,
	m.item,
	max(m.uit) as uit,
	max(replace(split_part(m.purchaser,',',2),'.','')) as purchaser,
	max(m.planner) as planner,
	sum(case when categoria ='PO(Remain)' then 
		coalesce(m.w01::numeric,0)+coalesce(m.w02::numeric,0)+coalesce(m.w03::numeric,0)+coalesce(m.w04::numeric,0)+coalesce(m.w05::numeric,0)+coalesce(m.w06::numeric,0)+coalesce(m.w07::numeric,0)+coalesce(m.w08::numeric,0)+coalesce(m.w09::numeric,0)+coalesce(m.w10::numeric,0)
	+	coalesce(m.w11::numeric,0)+coalesce(m.w12::numeric,0)+coalesce(m.w13::numeric,0)+coalesce(m.w14::numeric,0)+coalesce(m.w15::numeric,0)+coalesce(m.w16::numeric,0)+coalesce(m.w17::numeric,0)+coalesce(m.w18::numeric,0)+coalesce(m.w19::numeric,0)+coalesce(m.w20::numeric,0)
	+	coalesce(m.w21::numeric,0)+coalesce(m.w22::numeric,0) else 0 end ) as po_total,
	sum(case when categoria ='In-Transit' then 
		coalesce(m.w01::numeric,0)+coalesce(m.w02::numeric,0)+coalesce(m.w03::numeric,0)+coalesce(m.w04::numeric,0)+coalesce(m.w05::numeric,0)+coalesce(m.w06::numeric,0)+coalesce(m.w07::numeric,0)+coalesce(m.w08::numeric,0)+coalesce(m.w09::numeric,0)+coalesce(m.w10::numeric,0)
	+	coalesce(m.w11::numeric,0)+coalesce(m.w12::numeric,0)+coalesce(m.w13::numeric,0)+coalesce(m.w14::numeric,0)+coalesce(m.w15::numeric,0)+coalesce(m.w16::numeric,0)+coalesce(m.w17::numeric,0)+coalesce(m.w18::numeric,0)+coalesce(m.w19::numeric,0)+coalesce(m.w20::numeric,0)
	+	coalesce(m.w21::numeric,0)+coalesce(m.w22::numeric,0) else 0 end ) as transit_total
	
	from upload_mva m
	
	group by organizacao,item
),


mva_bom as(
select a.*,
m.purchaser, m.planner, m.po_total, m.transit_total,

--round((a.qpa_1 / a.qpa_2),2)*100 as perc_qpa,
CASE 
    WHEN a.qpa_2 > 0 THEN 
        ((a.qpa_1 / a.qpa_2) * 100)::bigint::text || '%' 
    ELSE '-' 
END AS perc_qpa,


case when a.contem_decimal 
		and a.supply_type='Assembly Pull'
		and a.uom='EA'   
		then 'ea' else '-' end as check_ea, 

case when round((a.qpa_1 / a.qpa_2),2) >= 5.0 
		and a.qty_supply_distinct =1 
		then 'qpa' else '-' end as check_qpa,

case when m.item is not null 
		and a.supply_type <> 'Assembly Pull'
		and a.qty_supply_distinct =1
		then 'supply_type' 
		else '-' end as check_supply_type

from bom_item a
join mva_item m
on a.organizacao = m.organizacao
and a.item = m.item

)
select 
row_number() over() as id,
z.organizacao, z.item, 
string_agg(distinct z.uit,'/' ) as uit,
string_agg(distinct z.uom,'/' ) as uom,

string_agg(distinct z.supply_type,'/') as supply_type,
string_agg(distinct z.purchaser,'/') as purchaser,
string_agg(distinct z.planner,'/') as planner,
string_agg(distinct z.qpa::text, ' / ' order by z.qpa::text desc) as qpa,
string_agg(distinct z.perc_qpa::text, ' / ' order by z.perc_qpa::text desc) as perc_qpa,  
MAX(
    concat_ws('/', 
        NULLIF(upper(z.check_ea), '-'), 
        NULLIF(upper(z.check_qpa), '-'), 
        NULLIF(upper(z.check_supply_type), '-')
    )
) AS checking,
	 



max(s.onhand) as onhand, 
max(z.po_total) as po_total, 
max(z.transit_total)as transit_total
from mva_bom z

left join stock_base s
on z.organizacao = s.organizacao
and z.item = s.item


where 
(z.check_ea <>'-' or
z.check_qpa <>'-' or
z.check_supply_type <>'-')

group by z.organizacao, z.item

 