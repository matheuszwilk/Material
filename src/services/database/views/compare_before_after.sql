SET work_mem = '256MB';

WITH current_load_date AS (
    -- Captura a data de referência real da carga atual
    SELECT MAX(transfer_date) AS max_date FROM bom_ben
),
data_pool AS (
    SELECT 
        organizacao, item, modelo, parent, uit, supply_type, fqu,
        'atual' AS origem
    FROM bom_ben
    
    UNION ALL
    
    SELECT 
        organizacao, item, modelo, parent, uit, supply_type, fqu,
        'anterior' AS origem
    FROM bom_ben_before
),
aggregated_data AS (
    SELECT 
        organizacao,
        item,
        -- Mapeia os valores ANTERIORES (bom_ben_before)
        MAX(modelo) FILTER (WHERE origem = 'anterior') AS modelo_before,
        MAX(parent) FILTER (WHERE origem = 'anterior') AS parent_before,
        MAX(uit) FILTER (WHERE origem = 'anterior') AS uit_before,
        MAX(supply_type) FILTER (WHERE origem = 'anterior') AS supply_type_before,
        MAX(fqu) FILTER (WHERE origem = 'anterior') AS fqu_before,
        
        -- Mapeia os valores ATUAIS (bom_ben)
        MAX(modelo) FILTER (WHERE origem = 'atual') AS modelo_after,
        MAX(parent) FILTER (WHERE origem = 'atual') AS parent_after,
        MAX(uit) FILTER (WHERE origem = 'atual') AS uit_after,
        MAX(supply_type) FILTER (WHERE origem = 'atual') AS supply_type_after,
        MAX(fqu) FILTER (WHERE origem = 'atual') AS fqu_after
    FROM data_pool
    --GROUP BY organizacao, item
	GROUP BY organizacao, modelo, parent, item

	
),
classified_data AS (
    SELECT 
         -- Garante a data máxima da tabela atual como a data real do evento
        TO_CHAR((SELECT max_date FROM current_load_date), 'YYYY-MM-DD') AS event_date,
		-- Nova regra de classificação com a premissa do novo modelo como 'adicao'
        CASE 
            WHEN modelo_after IS NULL THEN 'exclusao'
            WHEN modelo_before IS NULL THEN 'adicao'
            WHEN modelo_before IS DISTINCT FROM modelo_after THEN 'adicao' -- Se o modelo mudou, vira ADICAO
            ELSE 'alteracao' -- Só restará alteracao se os modelos forem iguais
        END AS type_divergence,
        
		organizacao,
        item,
        modelo_before, modelo_after,
        parent_before, parent_after,
        uit_before, uit_after,
        fqu_before, fqu_after,
        supply_type_before, supply_type_after
    FROM aggregated_data
),

divergence_final as (
SELECT * 
FROM classified_data
WHERE 
    (
	-- 1. Traz todas as adições (incluindo novos modelos) e exclusões
    type_divergence IN ('adicao', 'exclusao')
    
    -- 2. Traz as alterações reais nos outros 4 campos (visto que aqui modelo_before já é igual ao modelo_after)
    OR (
        type_divergence = 'alteracao' AND (
            parent_before      IS DISTINCT FROM parent_after OR
            uit_before         IS DISTINCT FROM uit_after OR
            supply_type_before IS DISTINCT FROM supply_type_after OR
            fqu_before         IS DISTINCT FROM fqu_after
        )
    ))

)
select
row_number() over() as id,
case when type_divergence='alteracao' 
		and parent_before is distinct from parent_after then 'PARENT'
	 when  type_divergence='alteracao'
	 	and uit_before is distinct from uit_after then 'UIT'
	 when type_divergence='alteracao' 
	 	and fqu_before is distinct from fqu_after then 'FQU'
	 when type_divergence='alteracao' 
	 	and supply_type_before is distinct from supply_type_after then 'SUPPLY_TYPE'
	 else upper(type_divergence) end
as type_detail,	 
* 

from divergence_final
--where type_divergence not in('adicao','exclusao')
;

