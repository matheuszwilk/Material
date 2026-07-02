export interface Patrulha {
    id: number 
    organizacao: string
    item: string
    descricao: string
    planner: string
    qty_antes: number | string
    qty_depois: number | string
    foto_antes: string[]
    foto_depois: string[]
    comments: string
    status: string
    data_patrulha: Date
    data_fechamento: Date
}