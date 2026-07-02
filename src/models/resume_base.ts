
export interface ResumeBase{
    id: number 
    organizacao: string
    item_patrulha: string
    descricao: string
    descricao_item: string
    item: string
    supply_type: string
    qpa_before: number | string
    qpa_after: number | string
    
    price_unit_before: number | string
    price_unit_after: number | string
    
    price_patrulha_unit_before: number | string
    price_patrulha_unit_after: number | string
    
    amt_unit_before: number | string
    amt_unit_after: number | string
    
    status_patrulha: string
    status_viabilidade: string
    
    currency_local: string
    phase_final: string

    status_compare: string

    data_patrulha: string

}