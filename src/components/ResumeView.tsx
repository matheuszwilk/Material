'use client';

import React, { useMemo, useState, useRef  } from 'react';
import { ResumeBase } from '@/src/models/resume_base';
import { Search, ChevronDown, ChevronRight, Download, ArrowUp, ArrowDown, MoveHorizontal, CornerDownRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip } from 'recharts';
import { DataTable, DataTableExpandedRows } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { FilterMatchMode } from 'primereact/api';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';

interface ResumeViewProps {
  initialData?: ResumeBase[];
}



interface ResumeSummary {
  id: string;
  item_patrulha: string;
  descricao: string;
  data_patrulha: string;
  organizacao: string;
  status_viabilidade: string;
  price_patrulha_unit_before: number;
  price_patrulha_unit_after: number;
  status_compare: string;
  itensFilhos: ResumeBase[];
}

export default function ResumeView(props: ResumeViewProps) {
  
  type TipoVariacao = 'AUMENTOU' | 'DIMINUIU' | 'AMBOS' | 'SEM_ALTERACAO';
  
  // 1. Referência necessária para a exportação do PrimeReact
  const dtRef = useRef<DataTable<any>>(null);
  
  
  const dadosSeguros = Array.isArray(props?.initialData) ? props.initialData : [];

  const [selectedOrg, setSelectedOrg] = useState<string>('All');
  const [selectedChange, setSelectedChange] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [globalFilterValue, setGlobalFilterValue] = useState<string>('');
  const [expandedRows, setExpandedRows] = useState<DataTableExpandedRows | any[]>([]);

  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  });

  const opcoesOrg = useMemo(() => {
    const orgs = new Set(dadosSeguros.map(d => d.organizacao).filter(Boolean));
    return ['All', ...Array.from(orgs)];
  }, [dadosSeguros]);

  const opcoesChange = useMemo(() => {
    const changes = new Set(dadosSeguros.map(d => d.status_compare).filter(Boolean));
    return ['All', ...Array.from(changes)];
  }, [dadosSeguros]);

  const opcoesStatus = useMemo(() => {
    const statuses = new Set(dadosSeguros.map(d => d.status_viabilidade).filter(Boolean));
    return ['All', ...Array.from(statuses)];
  }, [dadosSeguros]);

  const orgDropdownOptions = useMemo(
    () => opcoesOrg.map(org => ({ label: org === 'All' ? 'All Units' : org, value: org })),
    [opcoesOrg]
  );

  const changeDropdownOptions = useMemo(
    () => opcoesChange.map(change => ({ label: change === 'All' ? 'All Units' : change, value: change })),
    [opcoesChange]
  );

  const statusDropdownOptions = useMemo(
    () => opcoesStatus.map(st => ({ label: st === 'All' ? 'All Status' : st, value: st })),
    [opcoesStatus]
  );

  const dadosFiltradosBrutos = useMemo(() => {
    return dadosSeguros.filter(item => {
      const matchOrg = selectedOrg === 'All' || item.organizacao === selectedOrg;
      const matchChange = selectedChange === 'All' || item.status_compare === selectedChange;
      const matchStatus = selectedStatus === 'All' || item.status_viabilidade === selectedStatus;
      return matchOrg && matchChange && matchStatus;
    });
  }, [dadosSeguros, selectedOrg, selectedChange, selectedStatus]);

  const dadosResumidosAgrupados = useMemo(() => {
    const grupos: { [key: string]: ResumeSummary } = {};

    dadosFiltradosBrutos.forEach(item => {
      const chave = item.item_patrulha;
 // Converte os valores atuais do item para número com fallback para 0
    const valorBeforeAtual = Number(item.price_patrulha_unit_before || 0);
    const valorAfterAtual = Number(item.price_patrulha_unit_after || 0);


      if (!grupos[chave]) {
        grupos[chave] = {
          id: chave,
          item_patrulha: item.item_patrulha,
          descricao: item.descricao || 'No Description',
          data_patrulha: item.data_patrulha,
          organizacao: item.organizacao,
          status_viabilidade: item.status_viabilidade,
          // Inicializa direto com o valor do primeiro item do grupo
          price_patrulha_unit_before: valorBeforeAtual,
          price_patrulha_unit_after: valorAfterAtual,

          itensFilhos: [],
          status_compare: item.status_compare || ''
        };
      } 
      else {
      // Compara o valor guardado com o novo valor e mantém o maior
        grupos[chave].price_patrulha_unit_before = Math.max(grupos[chave].price_patrulha_unit_before, valorBeforeAtual);
        grupos[chave].price_patrulha_unit_after = Math.max(grupos[chave].price_patrulha_unit_after, valorAfterAtual);
      }
      grupos[chave].itensFilhos.push(item);
    });

    return Object.values(grupos);
  }, [dadosFiltradosBrutos]);

  const kpisCalculados = useMemo(() => {
    const totalItens = dadosFiltradosBrutos.length;
    let totalBefore = 0;
    let totalAfter = 0;
    let materialCount = 0;
    let supplierCount = 0;

    dadosFiltradosBrutos.forEach((row: any) => {
      totalBefore += Number(row.amt_unit_before || 0);
      totalAfter += Number(row.amt_unit_after || 0);
      if (row.phase_final === 'MATERIAL') materialCount++;
      if (row.phase_final === 'SUPPLIER') supplierCount++;
    });

    const economiaAbsoluta = totalBefore - totalAfter;
    const porcentagemVariacao = totalBefore > 0 ? (economiaAbsoluta / totalBefore) * 100 : 0;




    return {
      totalItens,
      totalBefore: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalBefore),
      totalAfter: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalAfter),
      trend: porcentagemVariacao.toFixed(1),
      isPositive: economiaAbsoluta >= 0,
      materialCount,
      supplierCount
    };
  }, [dadosFiltradosBrutos]);

  const handleGlobalFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    let _filters = { ...filters };
    _filters['global'].value = value as any;
    setFilters(_filters);
    setGlobalFilterValue(value);
  };


const formatarMoeda = (valor: number, casasDecimais: number = 2) => {
  if (valor === undefined || valor === null) return '-';
  
  return new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD',
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais
  }).format(valor);
};


const formatarNumero = (valor: number, casasDecimais: number = 2) => {
  if (valor === undefined || valor === null) return '-';
  
  return new Intl.NumberFormat('pt-BR', { 
    style: 'decimal', 
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais
  }).format(valor);
};




const analisarVariacaoResumo = (
  resumo: ResumeSummary, 
  campoBefore: 'price_unit_before' | 'price_patrulha_unit_before', 
  campoAfter: 'price_unit_after' | 'price_patrulha_unit_after'
): TipoVariacao => {
  if (!resumo) return 'SEM_ALTERACAO';

  let teveAumento = false;
  let teveDiminuicao = false;

  // 1. Analisa os valores do próprio objeto pai (Resumo)
  // Usamos os novos campos de patrulha para o pai
  const paiAntes = Number(resumo.price_patrulha_unit_before) || 0;
  const paiDepois = Number(resumo.price_patrulha_unit_after) || 0;
  
  if (paiDepois > paiAntes) teveAumento = true;
  if (paiDepois < paiAntes) teveDiminuicao = true;

  // 2. Analisa as variações individuais dentro dos itens filhos
  if (resumo.itensFilhos && resumo.itensFilhos.length > 0) {
    resumo.itensFilhos.forEach(filho => {
      // Para os filhos, tentamos ler dinamicamente o campo passado (ex: 'price_unit_before')
      const filhoAntes = Number(filho[campoBefore as any]) || 0;
      const filhoDepois = Number(filho[campoAfter as any]) || 0;
      
      if (filhoDepois > filhoAntes) teveAumento = true;
      if (filhoDepois < filhoAntes) teveDiminuicao = true;
    });
  }

  if (teveAumento && teveDiminuicao) return 'AMBOS';
  if (teveAumento) return 'AUMENTOU';
  if (teveDiminuicao) return 'DIMINUIU';
  return 'SEM_ALTERACAO';
};


const alteracaoTemplate = (
  resumo: ResumeSummary, 
  campoBefore: 'price_unit_before' | 'price_patrulha_unit_before', 
  campoAfter: 'price_unit_after' | 'price_patrulha_unit_after'
) => {
  // Executa a análise combinada (Pai + Filhos)
  const status = analisarVariacaoResumo(resumo, campoBefore, campoAfter);

  switch (status) {
    case 'AUMENTOU':
      return (
        <span title="Aumentou" className="inline-block">
          <ArrowUp className="text-brand-primary h-4 w-4 stroke-[3px]" />
        </span>
      );
    case 'DIMINUIU':
      return (
        <span title="Diminuiu" className="inline-block">
          <ArrowDown className="text-status-error h-4 w-4 stroke-[3px]" />
        </span>
      );
    case 'AMBOS':
      return (
        <div className="inline-flex items-center space-x-0.5" title="Houve aumentos e diminuições">
          <ArrowUp className="text-brand-primary h-4 w-4 stroke-[3px]" />
          <ArrowDown className="text-status-error h-4 w-4 stroke-[3px]" />
        </div>
      );
    default:
      return (
        <span title="Sem variação" className="inline-block opacity-40">
          <MoveHorizontal className="text-industrial-text-muted h-4 w-4 stroke-[2px]" />
        </span>
      );
  }
};




// 1. Seu template original do Status (Badge)
const statusViabilidadeTemplate = (rowData: any) => {
  const status = rowData.status_viabilidade;
  return (
    <span className={cn(
      "badge",
      status === 'APPROVED' ? "badge-success" :
      status === 'REJECTED' ? "badge-error" :
      status === 'ANALISYS' ? "badge-warning" :
      "badge-info"
    )}>
      <span className="badge-dot" />
      {status}
    </span>
  );
};

// 2. Novo template para o campo Item (Herda apenas a cor do texto)
const itemTemplate = (rowData: any) => {
  const status = rowData.status_viabilidade;
  return (
    <span className={cn(
      "font-medium", // Estilização base do seu texto
      status === 'APPROVED' ? "text-status-success" : 
      status === 'REJECTED' ? "text-status-error" : 
      status === 'ANALISYS' ? "text-status-warning" : 
      "text-brand-primary"
    )}>
      {rowData.item}
    </span>
  );
};



// 1. Seu template original do Status (Badge)
const statusCompareTemplate = (rowData: any) => {
  const status = rowData.status_compare;
  return (
    <span className={cn(
      "badge",
      status === 'NORMAL' ? "badge-success" :
      status === 'QPA/PRICE' ? "badge-error" :
      status === 'QPA' ? "badge-warning" :
      "badge-info"
    )}>
      <span className="badge-dot" />
      {status}
    </span>
  );
};


  const phaseTemplate = (phase: string) => {
    const progressValue = phase === 'MATERIAL' ? 40 : phase === 'SUPPLIER' ? 85 : 10;
    return (
      <div className="flex items-center space-x-2">
        <div className="w-16 bg-industrial-surface-highest h-1 rounded-full flex-shrink-0">
          <div className="bg-brand-primary h-full rounded-full" style={{ width: `${progressValue}%` }} />
        </div>
        <span className="text-[10px] uppercase font-bold">{phase}</span>
      </div>
    );
  };

  const expanderTemplate = (rowData: ResumeSummary) => {
    const isExpanded = expandedRows && expandedRows[rowData.id];
    return (
      <button 
        type="button" 
        onClick={() => {
          let _expandedRows = { ...expandedRows };
          if (_expandedRows[rowData.id]) {
            delete _expandedRows[rowData.id];
          } else {
            _expandedRows[rowData.id] = true;
          }
          setExpandedRows(_expandedRows);
        }}
        className="text-brand-primary hover:text-industrial-text transition-colors p-1"
        aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
      >
        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
    );
  };

  const obterCorDiferenca = (valor: number | null | undefined): string => {
  if (!valor) return "text-industrial-text-muted"; // Neutro se zero ou nulo
  if (valor < 0) return "text-status-error"; // Vermelho se negativo
  return "text-brand-primary"; // Azul se positivo
  };


  const rowExpansionTemplate = (data: ResumeSummary) => {
    return (
      <div className="p-4 bg-industrial-surface/40 border-l-2 border-brand-primary m-2 rounded-xl">
        <p className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-brand-primary mb-2 font-bold">
          <CornerDownRight className="w-3.5 h-3.5 shrink-0" />
          Components List for Patrol Item: {data.item_patrulha}
        </p>
        <DataTable 
          value={data.itensFilhos} 
          responsiveLayout="scroll"
          className="p-datatable-sm"
          pt={{
            root: { className: 'bg-transparent' },
            table: { className: 'w-full text-left border-collapse' },
            thead: { className: 'label-caps bg-industrial-surface-high/60 border-b border-industrial-outline/50' },
            tbody: { className: 'text-[11px] divide-y divide-industrial-outline/10 text-industrial-text-muted' }
          }}
        >
          <Column header="Org" field="organizacao" pt={{ headerCell: { className: 'px-4 py-2 font-mono text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 font-mono text-industrial-text' } }} />
          <Column header="Component"
            body={itemTemplate}

            field="item"
            pt={{ headerCell: { className: 'px-4 py-2 font-mono text-brand-primary ' },
                  bodyCell: { className: 'px-4 py-2 font-mono text-status-success' } }}

          />

          <Column header="Description" field="descricao_item" pt={{ headerCell: { className: 'px-4 py-2 font-mono text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 font-mono text-industrial-text text-[9px] max-w-[70px] truncate' } }} />
          <Column header="Supply Type" field="supply_type" pt={{ headerCell: { className: 'px-4 py-2 font-mono text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 font-mono text-industrial-text text-[9px] max-w-[70px] truncate'  } }} />
          <Column header="QPA BEF" field="qpa_before" pt={{ headerCell: { className: 'px-4 py-2 text-center text-industrial-text-muted' }, bodyCell: { className: 'px-6 py-4 text-right font-mono font-medium text-industrial-text-muted bg-transparent' } }} />
          <Column header="QPA AFT" field="qpa_after"  pt={{ headerCell: { className: 'px-4 py-2 text-center text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 text-center ' } }} />
          <Column 
            header="Dif QPA" 
            body={(row) => {
              const dif = (row.qpa_after || 0) - (row.qpa_before || 0);
              
              return (
                <span className={cn("font-mono font-medium", obterCorDiferenca(dif))}>
                  {formatarNumero(dif,4)}
                </span>
              );
            }} 
            pt={{ 
              headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, 
              bodyCell: { className: 'px-6 py-4 text-right bg-transparent' } 
            }} 
          />

          
          <Column header="Price Bef" body={(row) => formatarMoeda(row.price_unit_before,4)} pt={{ headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, bodyCell: { className: 'px-6 py-4 text-right font-mono font-medium text-industrial-text-muted bg-transparent' } }} />
          <Column header="Price Aft" body={(row) => formatarMoeda(row.price_unit_after,4)} pt={{ headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 text-right font-mono' } }} />
          <Column 
            header="Dif Price" 
            body={(row) => {
              const dif = (row.price_unit_after || 0) - (row.price_unit_before || 0);
              
              return (
                <span className={cn("font-mono font-medium", obterCorDiferenca(dif))}>
                  {formatarMoeda(dif,4)}
                </span>
              );
            }} 
            pt={{ 
              headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, 
              bodyCell: { className: 'px-6 py-4 text-right bg-transparent' } 
            }} 
          />

          
          <Column header="Change"  
                field="status_compare"
                body={statusCompareTemplate}
                sortable
               
          />
          

          
         {/*} <Column header="Phase" body={(row) => phaseTemplate(row.phase_final)} pt={{ headerCell: { className: 'px-4 py-2 text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2' } }} /> */}
          
        </DataTable>
      </div>
    );
  };


  // 2. Função que dispara o download do arquivo CSV
  const exportarTabelaCSV = () => {
    dtRef.current?.exportCSV();
  };




    return (
    <div className="space-y-6 animate-in fade-in duration-500 text-industrial-text">
      <header className="page-header">
        <div className="space-y-1">
          <p className="eyebrow">Procurement</p>
          <h1 className="page-title">MPS Resume</h1>
          <p className="page-subtitle">Screen Resume / Detail.</p>
        </div>

        {/* Bloco Superior Unificado responsivo (flex-wrap em telas menores) */}
        <div className="flex flex-wrap items-center gap-3 max-w-full">

          {/* Container de Filtros com larguras e paddings reduzidos */}
          <div className="flex flex-wrap surface-card p-0.5 min-h-[48px] items-center text-[11px]">

            {/* Filtro Organization */}
            <div className="px-2.5 py-1 border-r border-industrial-outline">
              <p className="label-caps !text-[8px] mb-0.5 tracking-tight">Organization</p>
              <Dropdown
                value={selectedOrg}
                onChange={(e) => setSelectedOrg(e.value)}
                options={orgDropdownOptions}
                optionLabel="label"
                className="max-w-[110px]"
              />
            </div>

            {/* Filtro Changes */}
            <div className="px-2.5 py-1 border-r border-industrial-outline">
              <p className="label-caps !text-[8px] mb-0.5 tracking-tight">Changes</p>
              <Dropdown
                value={selectedChange}
                onChange={(e) => setSelectedChange(e.value)}
                options={changeDropdownOptions}
                optionLabel="label"
                className="max-w-[110px]"
              />
            </div>

            {/* Filtro Status */}
            <div className="px-2.5 py-1">
              <p className="label-caps !text-[8px] mb-0.5 tracking-tight">Status</p>
              <Dropdown
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.value)}
                options={statusDropdownOptions}
                optionLabel="label"
                className="max-w-[110px]"
              />
            </div>
          </div>

          {/* Botão Export CSV Compacto */}
          <Button
            type="button"
            onClick={exportarTabelaCSV}
            severity="secondary"
            className="h-[48px] flex-shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </Button>

        </div>
      </header>


      

      {/* KPI Cards */}
      
      

        
     

      {/* Tabela Principal e Grafico */}
      <div className="grid grid-cols-1 gap-6">
        <div className="industrial-card !p-0 overflow-hidden flex flex-col justify-between">
          <div className="px-6 py-4 border-b border-industrial-outline flex flex-col sm:flex-row gap-4 justify-between sm:items-center bg-industrial-surface-high/30">
            <h3 className="section-title">Patrol Item Summary Review (Aggregated)</h3>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-2.5 text-industrial-text-muted z-10" />
              <InputText
                type="text"
                value={globalFilterValue}
                onChange={handleGlobalFilterChange}
                placeholder="Search patrol, status..."
                className="w-full sm:w-56 pl-8 pr-3"
              />
            </div>
          </div>
          
          <div className="w-full overflow-x-auto">
            <DataTable 
              value={dadosResumidosAgrupados}
              ref={dtRef}
              exportFilename="patrulha_summary_report" 
              responsiveLayout="scroll"
              paginator
              rows={5}
              filters={filters}
              globalFilterFields={['item_patrulha', 'descricao','status_viabilidade']}
              expandedRows={expandedRows}
              onRowToggle={(e) => setExpandedRows(e.data)}
              rowExpansionTemplate={rowExpansionTemplate}
              dataKey="id"
              pt={{
                root: { className: 'bg-transparent' },
                table: { className: 'w-full text-left border-collapse' },
                thead:  {root: { className: 'label-caps bg-industrial-surface-highest/50 border-b border-industrial-outline' }},
                tbody:  {root: { className: 'text-xs divide-y divide-industrial-outline/30' }},
                paginator: {root: { className: 'bg-industrial-surface-high/30 border-t border-industrial-outline text-industrial-text p-2 text-xs' }}
              }}
            >
              <Column 
                  expander={true} // ◄ Define que esta coluna controla a expansão
                  body={expanderTemplate} // ◄ Passa a função visual para a propriedade correta 
                  style={{ width: '3rem' }} 
                  pt={{ bodyCell: { className: 'bg-transparent text-center' } }} 
              />
              <Column 
                field="item_patrulha" 
                header="Patrol Item ID" 
                sortable
                pt={{
                  headerCell: { className: 'px-6 py-3 font-bold tracking-wider cursor-pointer select-none hover:bg-industrial-surface-highest/30' },
                  bodyCell: { className: 'px-6 py-4 font-mono text-brand-primary font-medium bg-transparent' }
                }}
              />
              <Column 
                field="descricao" 
                header="Description" 
                sortable
                pt={{
                  headerCell: { className: 'px-6 py-3 font-bold tracking-wider cursor-pointer select-none hover:bg-industrial-surface-highest/30' },
                  bodyCell: { className: 'px-6 py-4 text-industrial-text-muted bg-transparent max-w-[160px] truncate' }
                }}
              />


              <Column 
                field="data_patrulha" 
                header="Date Patrol" 
                sortable
                pt={{
                  headerCell: { className: 'px-6 py-3 font-bold tracking-wider cursor-pointer select-none hover:bg-industrial-surface-highest/30' },
                  bodyCell: { className: 'px-6 py-4 text-industrial-text-muted bg-transparent max-w-[160px] truncate' }
                }}
              />

              <Column 
                field="status_viabilidade"
                header="Viability" 
                body={statusViabilidadeTemplate}
                sortable
               
              />


             

              <Column 
                  header="Chg Price" 
                  // ✅ Agora envia o row completo para avaliar as regras do pai e dos filhos simultaneamente
                  body={(row: ResumeSummary) => alteracaoTemplate(row, 'price_unit_before', 'price_unit_after')}
                  pt={{
                    headerCell: { className: 'px-4 py-3 font-bold text-center tracking-wider text-industrial-text-muted' },
                    bodyCell: { className: 'px-4 py-4 text-center bg-transparent' }
                  }}
              />



              <Column header="Price Bef" body={(row) => formatarMoeda(row.price_patrulha_unit_before,2)} pt={{ headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, bodyCell: { className: 'px-6 py-4 text-right font-mono font-medium text-industrial-text-muted bg-transparent' } }} />
              <Column header="Price Aft" body={(row) => formatarMoeda(row.price_patrulha_unit_after,2)} pt={{ headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 text-right font-mono' } }} />
              
              <Column header="Dif Price" 
                    body={(row) => {
                      const dif = (row.price_patrulha_unit_after || 0) - (row.price_patrulha_unit_before || 0);
                      
                      return (
                        <span className={cn("font-mono font-medium", obterCorDiferenca(dif))}>
                          {formatarMoeda(dif,2)}
                        </span>
                      );
                    }} 
                    pt={{ 
                      headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, 
                      bodyCell: { className: 'px-6 py-4 text-right bg-transparent' } 
                    }} 
              />


              
            </DataTable>
          </div>
        </div>

        {/* Historico Grafico Lateral */}
        
      </div>
    </div>
    );
}  

