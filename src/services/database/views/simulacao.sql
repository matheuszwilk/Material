 WITH mva_mapeamento AS (
         SELECT a.organizacao,
            a.item,
            a.uit,
            a.planner,
            a.purchaser,
            a.model,
            a.categoria AS categoria_original,
                CASE
                    WHEN a.categoria = 'PO(Remain)'::text THEN '1.PO'::text
                    WHEN a.categoria = 'In-Transit'::text THEN '2.TRANSIT'::text
                    WHEN a.categoria = 'Supply Plan'::text THEN '3.DEM_OTHERS'::text
                    WHEN a.categoria = 'Gross Req'::text THEN '4.DEM_MVA'::text
                    WHEN a.categoria = 'Balance'::text THEN '5.BALANCE'::text
                    ELSE 'OTHERS'::text
                END AS categoria,
            COALESCE(a.w01::numeric, 0::numeric) AS w01,
            COALESCE(a.w02::numeric, 0::numeric) AS w02,
            COALESCE(a.w03::numeric, 0::numeric) AS w03,
            COALESCE(a.w04::numeric, 0::numeric) AS w04,
            COALESCE(a.w05::numeric, 0::numeric) AS w05,
            COALESCE(a.w06::numeric, 0::numeric) AS w06,
            COALESCE(a.w07::numeric, 0::numeric) AS w07,
            COALESCE(a.w08::numeric, 0::numeric) AS w08,
            COALESCE(a.w09::numeric, 0::numeric) AS w09,
            COALESCE(a.w10::numeric, 0::numeric) AS w10,
            COALESCE(a.w11::numeric, 0::numeric) AS w11,
            COALESCE(a.w12::numeric, 0::numeric) AS w12,
            COALESCE(a.w13::numeric, 0::numeric) AS w13,
            COALESCE(a.w14::numeric, 0::numeric) AS w14,
            COALESCE(a.w15::numeric, 0::numeric) AS w15,
            COALESCE(a.w16::numeric, 0::numeric) AS w16,
            COALESCE(a.w17::numeric, 0::numeric) AS w17,
            COALESCE(a.w18::numeric, 0::numeric) AS w18,
            COALESCE(a.w19::numeric, 0::numeric) AS w19,
            COALESCE(a.w20::numeric, 0::numeric) AS w20,
            COALESCE(a.w21::numeric, 0::numeric) AS w21,
            COALESCE(a.w22::numeric, 0::numeric) AS w22
           FROM upload_mva a
          WHERE a.categoria = ANY (ARRAY['PO(Remain)'::text, 'In-Transit'::text, 'Supply Plan'::text, 'Gross Req'::text, 'Balance'::text])
          ORDER BY a.id
        ), mva_calculo AS (
         SELECT row_number() OVER () AS id,
            a.organizacao,
            a.item,
            a.uit,
            a.planner,
            a.purchaser,
            a.model,
            s_1.onhand,
            a.categoria,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w01, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w01, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w01, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w01, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w01, 0::numeric) - COALESCE(df.w01, 0::numeric)
                    ELSE 0::numeric
                END AS w01,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w02, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w02, 0::numeric) - COALESCE(t.w01, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w02, 0::numeric) - COALESCE(df.w01, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w02, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w02, 0::numeric) - COALESCE(df.w02, 0::numeric)
                    ELSE 0::numeric
                END AS w02,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w03, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w03, 0::numeric) - COALESCE(t.w02, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w03, 0::numeric) - COALESCE(df.w02, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w03, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w03, 0::numeric) - COALESCE(df.w03, 0::numeric)
                    ELSE 0::numeric
                END AS w03,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w04, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w04, 0::numeric) - COALESCE(t.w03, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w04, 0::numeric) - COALESCE(df.w03, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w04, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w04, 0::numeric) - COALESCE(df.w04, 0::numeric)
                    ELSE 0::numeric
                END AS w04,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w05, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w05, 0::numeric) - COALESCE(t.w04, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w05, 0::numeric) - COALESCE(df.w04, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w05, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w05, 0::numeric) - COALESCE(df.w05, 0::numeric)
                    ELSE 0::numeric
                END AS w05,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w06, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w06, 0::numeric) - COALESCE(t.w05, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w06, 0::numeric) - COALESCE(df.w05, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w06, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w06, 0::numeric) - COALESCE(df.w06, 0::numeric)
                    ELSE 0::numeric
                END AS w06,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w07, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w07, 0::numeric) - COALESCE(t.w06, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w07, 0::numeric) - COALESCE(df.w06, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w07, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w07, 0::numeric) - COALESCE(df.w07, 0::numeric)
                    ELSE 0::numeric
                END AS w07,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w08, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w08, 0::numeric) - COALESCE(t.w07, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w08, 0::numeric) - COALESCE(df.w07, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w08, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w08, 0::numeric) - COALESCE(df.w08, 0::numeric)
                    ELSE 0::numeric
                END AS w08,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w09, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w09, 0::numeric) - COALESCE(t.w08, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w09, 0::numeric) - COALESCE(df.w08, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w09, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w09, 0::numeric) - COALESCE(df.w09, 0::numeric)
                    ELSE 0::numeric
                END AS w09,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w10, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w10, 0::numeric) - COALESCE(t.w09, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w10, 0::numeric) - COALESCE(df.w09, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w10, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w10, 0::numeric) - COALESCE(df.w10, 0::numeric)
                    ELSE 0::numeric
                END AS w10,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w11, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w11, 0::numeric) - COALESCE(t.w10, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w11, 0::numeric) - COALESCE(df.w10, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w11, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w11, 0::numeric) - COALESCE(df.w11, 0::numeric)
                    ELSE 0::numeric
                END AS w11,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w12, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w12, 0::numeric) - COALESCE(t.w11, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w12, 0::numeric) - COALESCE(df.w11, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w12, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w12, 0::numeric) - COALESCE(df.w12, 0::numeric)
                    ELSE 0::numeric
                END AS w12,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w13, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w13, 0::numeric) - COALESCE(t.w12, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w13, 0::numeric) - COALESCE(df.w12, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w13, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w13, 0::numeric) - COALESCE(df.w13, 0::numeric)
                    ELSE 0::numeric
                END AS w13,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w14, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w14, 0::numeric) - COALESCE(t.w13, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w14, 0::numeric) - COALESCE(df.w13, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w14, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w14, 0::numeric) - COALESCE(df.w14, 0::numeric)
                    ELSE 0::numeric
                END AS w14,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w15, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w15, 0::numeric) - COALESCE(t.w14, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w15, 0::numeric) - COALESCE(df.w14, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w15, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w15, 0::numeric) - COALESCE(df.w15, 0::numeric)
                    ELSE 0::numeric
                END AS w15,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w16, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w16, 0::numeric) - COALESCE(t.w15, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w16, 0::numeric) - COALESCE(df.w15, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w16, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w16, 0::numeric) - COALESCE(df.w16, 0::numeric)
                    ELSE 0::numeric
                END AS w16,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w17, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w17, 0::numeric) - COALESCE(t.w17, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w17, 0::numeric) - COALESCE(df.w16, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w17, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w17, 0::numeric) - COALESCE(df.w17, 0::numeric)
                    ELSE 0::numeric
                END AS w17,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w18, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w18, 0::numeric) - COALESCE(t.w17, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w18, 0::numeric) - COALESCE(df.w17, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w18, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w18, 0::numeric) - COALESCE(df.w18, 0::numeric)
                    ELSE 0::numeric
                END AS w18,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w19, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w19, 0::numeric) - COALESCE(t.w18, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w19, 0::numeric) - COALESCE(df.w18, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w19, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w19, 0::numeric) - COALESCE(df.w19, 0::numeric)
                    ELSE 0::numeric
                END AS w19,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w20, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w20, 0::numeric) - COALESCE(t.w19, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w20, 0::numeric) - COALESCE(df.w19, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w20, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w20, 0::numeric) - COALESCE(df.w20, 0::numeric)
                    ELSE 0::numeric
                END AS w20,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w21, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w21, 0::numeric) - COALESCE(t.w20, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w21, 0::numeric) - COALESCE(df.w20, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w21, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w21, 0::numeric) - COALESCE(df.w21, 0::numeric)
                    ELSE 0::numeric
                END AS w21,
                CASE
                    WHEN a.categoria = '1.PO'::text THEN COALESCE(p.w22, 0::numeric)
                    WHEN a.categoria = '2.TRANSIT'::text THEN COALESCE(t.w22, 0::numeric) - COALESCE(t.w21, 0::numeric)
                    WHEN a.categoria = '3.DEM_OTHERS'::text THEN COALESCE(df.w22, 0::numeric) - COALESCE(df.w21, 0::numeric)
                    WHEN a.categoria = '4.DEM_MVA'::text THEN COALESCE(d.w22, 0::numeric)
                    WHEN a.categoria = '5.BALANCE'::text THEN COALESCE(s_1.onhand::numeric, 0::numeric) + COALESCE(t.w22, 0::numeric) - COALESCE(df.w22, 0::numeric)
                    ELSE 0::numeric
                END AS w22
           FROM mva_mapeamento a
             LEFT JOIN mva_mapeamento p ON a.organizacao = p.organizacao AND a.item = p.item AND a.categoria = p.categoria AND p.categoria = '1.PO'::text
             LEFT JOIN mva_mapeamento d ON a.organizacao = d.organizacao AND a.item = d.item AND a.categoria = d.categoria AND d.categoria = '4.DEM_MVA'::text
             LEFT JOIN dem_acumulada df ON a.organizacao = df.organizacao::text AND a.item = df.item::text
             LEFT JOIN transit_acumulado t ON a.organizacao = t.organizacao AND a.item = t.item
             LEFT JOIN upload_mrpw s_1 ON a.organizacao = s_1.organizacao::text AND a.item = s_1.item::text
        )
 SELECT id,
    organizacao,
    item,
    uit,
    planner,
    purchaser,
    model,
    onhand,
    categoria,
    w01,
    w02,
    w03,
    w04,
    w05,
    w06,
    w07,
    w08,
    w09,
    w10,
    w11,
    w12,
    w13,
    w14,
    w15,
    w16,
    w17,
    w18,
    w19,
    w20,
    w21,
    w22,
    score_criticidade
   FROM ( SELECT mva_calculo.id,
            mva_calculo.organizacao,
            mva_calculo.item,
            mva_calculo.uit,
            mva_calculo.planner,
            mva_calculo.purchaser,
            mva_calculo.model,
            mva_calculo.onhand,
            mva_calculo.categoria,
            mva_calculo.w01,
            mva_calculo.w02,
            mva_calculo.w03,
            mva_calculo.w04,
            mva_calculo.w05,
            mva_calculo.w06,
            mva_calculo.w07,
            mva_calculo.w08,
            mva_calculo.w09,
            mva_calculo.w10,
            mva_calculo.w11,
            mva_calculo.w12,
            mva_calculo.w13,
            mva_calculo.w14,
            mva_calculo.w15,
            mva_calculo.w16,
            mva_calculo.w17,
            mva_calculo.w18,
            mva_calculo.w19,
            mva_calculo.w20,
            mva_calculo.w21,
            mva_calculo.w22,
            max(
                CASE
                    WHEN mva_calculo.categoria = '5.BALANCE'::text THEN (mva_calculo.w01 < 0::numeric)::integer * 22 + (mva_calculo.w02 < 0::numeric)::integer * 21 + (mva_calculo.w03 < 0::numeric)::integer * 20 + (mva_calculo.w04 < 0::numeric)::integer * 19 + (mva_calculo.w05 < 0::numeric)::integer * 18 + (mva_calculo.w06 < 0::numeric)::integer * 17 + (mva_calculo.w07 < 0::numeric)::integer * 16 + (mva_calculo.w08 < 0::numeric)::integer * 15 + (mva_calculo.w09 < 0::numeric)::integer * 14 + (mva_calculo.w10 < 0::numeric)::integer * 13 + (mva_calculo.w11 < 0::numeric)::integer * 12 + (mva_calculo.w12 < 0::numeric)::integer * 11 + (mva_calculo.w13 < 0::numeric)::integer * 10 + (mva_calculo.w14 < 0::numeric)::integer * 9 + (mva_calculo.w15 < 0::numeric)::integer * 8 + (mva_calculo.w16 < 0::numeric)::integer * 7 + (mva_calculo.w17 < 0::numeric)::integer * 6 + (mva_calculo.w18 < 0::numeric)::integer * 5 + (mva_calculo.w19 < 0::numeric)::integer * 4 + (mva_calculo.w20 < 0::numeric)::integer * 3 + (mva_calculo.w21 < 0::numeric)::integer * 2 + (mva_calculo.w22 < 0::numeric)::integer * 1
                    ELSE 0
                END) OVER (PARTITION BY mva_calculo.organizacao, mva_calculo.item) AS score_criticidade
           FROM mva_calculo
          WHERE mva_calculo.organizacao = ANY (ARRAY['NW7'::text, 'NW8'::text, 'NWQ'::text])) s
  ORDER BY score_criticidade DESC, organizacao, item, categoria;