
export interface ListagemGeral{
    id: number 
    organizacao: string
    modelo: string
    parent: string
    item_patrulha: string
    item: string
    nivel: string
    descricao: string
    planner: string
    qty_before_assy: number | string
    qty_after_assy: number | string
    date_bom_before: string
    qpa_before: number | string
    qpa_after: number | string
    price_before: number | string
    price_after: number | string
    amt_unit_before: number | string
    amt_unit_after: number | string
    

    
    
    data_patrulha: string
    comments_patrulha: string
    status_patrulha: string
    data_viabilidade: string
    comments_viabilidade: string
    status_viabilidade: string

}