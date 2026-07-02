with bom_base_cmdty AS (
    SELECT
        a.id, -- Inclua o ID aqui para poder ordenar depois
        case when upper(a.supplier) ='CNX' then 'NW7'
			 when upper(a.supplier) ='CNJ' then 'NW8'
			 when upper(a.supplier) ='CNT' then 'NWQ'
			 else 'OTHER' end as organizacao,
		left(a.modelo,strpos(a.modelo,'.')-1) as model,	 
		
        a.modelo,
        a.parent,
		a.parent_uit,
        a.nivel::int AS nivel,
        a.item,
		a.uit,
		a,descricao,
		a.spec,
		a.class_code,
		a.uom,
		replace(a.extended_quantity,',','.')::numeric as fqu,
		--a.fqu,
		a.supply_type,
     	--a.p2,a.p3,a.p4,a.p5,a.p6,a.p7,a.p8,a.p9,a.p10,a.p11,a.p12

-- Cria colunas 'âncora' para cada nível
        CASE WHEN a.nivel::int = 2  THEN a.parent END as l2,
        CASE WHEN a.nivel::int = 3  THEN a.parent END as l3,
        CASE WHEN a.nivel::int = 4  THEN a.parent END as l4,
        CASE WHEN a.nivel::int = 5  THEN a.parent END as l5,
        CASE WHEN a.nivel::int = 6  THEN a.parent END as l6,
        CASE WHEN a.nivel::int = 7  THEN a.parent END as l7,
        CASE WHEN a.nivel::int = 8  THEN a.parent END as l8,
        CASE WHEN a.nivel::int = 9  THEN a.parent END as l9,
        CASE WHEN a.nivel::int = 10 THEN a.parent END as l10,
        CASE WHEN a.nivel::int = 11 THEN a.parent END as l11,
        CASE WHEN a.nivel::int = 12 THEN a.parent END as l12



    FROM mps_bom_supplier a
    WHERE a.nivel::text <> 'Level'
	AND replace(a.extended_quantity,',','.')::numeric >0
	--AND replace(a.fqu::text,',','.')::numeric >0
	
),

grupos AS (
    -- Conta quantas vezes um novo parent apareceu em cada nível até a linha atual
    SELECT *,
        COUNT(l2)  OVER (ORDER BY id) as g2,
        COUNT(l3)  OVER (ORDER BY id) as g3,  
		COUNT(l4)  OVER (ORDER BY id) as g4,
        COUNT(l5)  OVER (ORDER BY id) as g5,  
		COUNT(l6)  OVER (ORDER BY id) as g6,
        COUNT(l7)  OVER (ORDER BY id) as g7,  
		COUNT(l8)  OVER (ORDER BY id) as g8,
        COUNT(l9)  OVER (ORDER BY id) as g9,  
		COUNT(l10) OVER (ORDER BY id) as g10,
        COUNT(l11) OVER (ORDER BY id) as g11, 
		COUNT(l12) OVER (ORDER BY id) as g12
    FROM bom_base_cmdty
),
bom_ajustado as(
  SELECT 
        id, organizacao, model,modelo, parent, parent_uit, nivel, item, descricao, uit, fqu,supply_type,class_code, uom,
        FIRST_VALUE(l2)  OVER (PARTITION BY g2  ORDER BY id) as v02,
        FIRST_VALUE(l3)  OVER (PARTITION BY g3  ORDER BY id) as v03,
        FIRST_VALUE(l4)  OVER (PARTITION BY g4  ORDER BY id) as v04,
        FIRST_VALUE(l5)  OVER (PARTITION BY g5  ORDER BY id) as v05,
        FIRST_VALUE(l6)  OVER (PARTITION BY g6  ORDER BY id) as v06,
        FIRST_VALUE(l7)  OVER (PARTITION BY g7  ORDER BY id) as v07,
        FIRST_VALUE(l8)  OVER (PARTITION BY g8  ORDER BY id) as v08,
        FIRST_VALUE(l9)  OVER (PARTITION BY g9  ORDER BY id) as v09,
        FIRST_VALUE(l10) OVER (PARTITION BY g10 ORDER BY id) as v10,
        FIRST_VALUE(l11) OVER (PARTITION BY g11 ORDER BY id) as v11,
        FIRST_VALUE(l12) OVER (PARTITION BY g12 ORDER BY id) as v12
    
FROM grupos
ORDER BY id
),

bom_final as(
SELECT 
    id, organizacao, model, modelo, parent,nivel, parent_uit, item, descricao, uit, fqu, supply_type, class_code, uom,
    CASE WHEN nivel >= 2  THEN v02 END as p02,
    CASE WHEN nivel >= 3  THEN v03 END as p03,
    CASE WHEN nivel >= 4  THEN v04 END as p04,
    CASE WHEN nivel >= 5  THEN v05 END as p05,
    CASE WHEN nivel >= 6  THEN v06 END as p06,
    CASE WHEN nivel >= 7  THEN v07 END as p07,
    CASE WHEN nivel >= 8  THEN v08 END as p08,
    CASE WHEN nivel >= 9  THEN v09 END as p09,
    CASE WHEN nivel >= 10 THEN v10 END as p10,
    CASE WHEN nivel >= 11 THEN v11 END as p11,
    CASE WHEN nivel >= 12 THEN v12 END as p12
FROM bom_ajustado
ORDER BY id

)
select 
id,
organizacao,
modelo,
parent,
item,
nivel,
descricao,
fqu,
supply_type,
class_code,
p02,p03,p04,p05,p06,
p07,p08,p09,p10


from bom_final
where (
class_code like 'MAY%' or 
class_code like 'MFZ%' or 
class_code like 'RAB%' or 
class_code like 'MHZ00%'
)
