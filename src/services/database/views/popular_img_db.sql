UPDATE mps_patrulha
SET 
    foto_antes = ARRAY[concat('antes/', organizacao, item, '_01.png')],
    foto_depois = ARRAY[concat('depois/', organizacao, item, '_02.png')]
--WHERE (foto_antes IS NULL OR cardinality(foto_antes) = 0)
where item='AJR76682310'
and organizacao='NWQ'