with bom_start as(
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
b.date_start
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
s.supply_type
from mps_explosion_package_supplier s
group by
s.organizacao,
s.modelo,
s.item,
s.parent,
s.nivel,
s.descricao,
s.fqu,
s.supply_type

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
b.date_start,
b.qpa_before,
string_agg(distinct s.qpa_after::text,'/') as qpa_after
from bom_start b

left join bom_supplier s
on b.organizacao=s.organizacao
and b.modelo = s.modelo
and b.parent = s.parent
and b.item = s.item

group by
b.organizacao,
b.item_patrulha,
b.item,
b.descricao,
b.supply_type,
b.date_start,
b.qpa_before

order by 
b.organizacao,
b.item_patrulha
)

select a.*,
p.qty_antes as qty_before,
p.qty_depois as qty_after,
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

