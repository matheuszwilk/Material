'use client';

import React, { useMemo, useState, useRef  } from 'react';
import { ResumeBase } from '@/src/models/resume_base';
import { TrendingUp, Search, ChevronDown, ChevronRight, Download } from 'lucide-react';
import { cn } from '../lib/utils';
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip } from 'recharts';
import { DataTable, DataTableExpandedRows } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { FilterMatchMode } from 'primereact/api';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';

interface DashboardViewProps {
  initialData?: ResumeBase[];
}



interface ResumeSummary {
  id: string;
  item_patrulha: string;
  descricao: string;
  organizacao: string;
  status_viabilidade: string;
  amt_unit_before: number;
  amt_unit_after: number;
  itensFilhos: ResumeBase[];
}

export default function DashboardView(props: DashboardViewProps) {
  // 1. Referência necessária para a exportação do PrimeReact
  const dtRef = useRef<DataTable<any>>(null);
  
  
  const dadosSeguros = Array.isArray(props?.initialData) ? props.initialData : [];

  const [selectedOrg, setSelectedOrg] = useState<string>('All');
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

  const opcoesStatus = useMemo(() => {
    const statuses = new Set(dadosSeguros.map(d => d.status_viabilidade).filter(Boolean));
    return ['All', ...Array.from(statuses)];
  }, [dadosSeguros]);

  const orgDropdownOptions = useMemo(
    () => opcoesOrg.map(org => ({ label: org === 'All' ? 'All Units' : org, value: org })),
    [opcoesOrg]
  );

  const statusDropdownOptions = useMemo(
    () => opcoesStatus.map(st => ({ label: st === 'All' ? 'All Status' : st, value: st })),
    [opcoesStatus]
  );

  const plannerDropdownOptions = useMemo(
    () => [{ label: 'All Planners', value: 'All' }],
    []
  );

  const dadosFiltradosBrutos = useMemo(() => {
    return dadosSeguros.filter(item => {
      const matchOrg = selectedOrg === 'All' || item.organizacao === selectedOrg;
      const matchStatus = selectedStatus === 'All' || item.status_viabilidade === selectedStatus;
      return matchOrg && matchStatus;
    });
  }, [dadosSeguros, selectedOrg, selectedStatus]);

  const dadosResumidosAgrupados = useMemo(() => {
    const grupos: { [key: string]: ResumeSummary } = {};

    dadosFiltradosBrutos.forEach(item => {
      const chave = item.item_patrulha;
      if (!grupos[chave]) {
        grupos[chave] = {
          id: chave,
          item_patrulha: item.item_patrulha,
          descricao: item.descricao || 'No Description',
          organizacao: item.organizacao,
          status_viabilidade: item.status_viabilidade,
          amt_unit_before: 0,
          amt_unit_after: 0,
          itensFilhos: []
        };
      }
      grupos[chave].amt_unit_before += Number(item.amt_unit_before || 0);
      grupos[chave].amt_unit_after += Number(item.amt_unit_after || 0);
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

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(valor);
  };

  const statusViabilidadeTemplate = (status: string) => {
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
        aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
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
      >
        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
    );
  };

  const rowExpansionTemplate = (data: ResumeSummary) => {
    return (
      <div className="p-4 bg-industrial-surface/40 border-l-2 border-brand-primary m-2 rounded-xl">
        <p className="text-[10px] font-mono uppercase tracking-wider text-brand-primary mb-2 font-bold">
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
          <Column field="item" header="Component ID" pt={{ headerCell: { className: 'px-4 py-2 font-mono text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 font-mono text-industrial-text' } }} />
          <Column field="qpa" header="QPA" pt={{ headerCell: { className: 'px-4 py-2 text-center text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 text-center' } }} />
          <Column header="Phase" body={(row) => phaseTemplate(row.phase_final)} pt={{ headerCell: { className: 'px-4 py-2 text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2' } }} />
          <Column header="Unit Before" body={(row) => formatarMoeda(row.amt_unit_before)} pt={{ headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 text-right font-mono' } }} />
          <Column header="Unit After" body={(row) => formatarMoeda(row.amt_unit_after)} pt={{ headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 text-right font-mono' } }} />
          <Column header="Total Amt After" body={(row) => formatarMoeda(row.amt_unit_after)} pt={{ headerCell: { className: 'px-4 py-2 text-right text-industrial-text-muted' }, bodyCell: { className: 'px-4 py-2 text-right font-mono font-bold text-brand-primary' } }} />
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
          <h1 className="page-title">Material Packing System Performance</h1>
          <p className="page-subtitle">Real-time optimization metrics and hierarchical phase tracking.</p>
        </div>

        {/* Bloco Superior Unificado responsivo: permite quebra de linha no mobile */}
        <div className="flex flex-wrap items-center gap-3 max-w-full">

          {/* Container de Filtros responsivo */}
          <div className="flex flex-wrap bg-industrial-surface border border-industrial-outline rounded-lg p-0.5 items-center text-[11px] w-full sm:w-auto">

            {/* Filtro Organization */}
            <div className="px-2.5 py-1 sm:border-r border-industrial-outline w-full sm:w-auto">
              <p className="label-caps !text-[8px] mb-0.5 tracking-tight">Organization</p>
              <Dropdown
                value={selectedOrg}
                onChange={(e) => setSelectedOrg(e.value)}
                options={orgDropdownOptions}
                optionLabel="label"
                className="w-full sm:w-auto"
              />
            </div>

            {/* Filtro Planner */}
            <div className="px-2.5 py-1 sm:border-r border-industrial-outline w-full sm:w-auto">
              <p className="label-caps !text-[8px] mb-0.5 tracking-tight">Planner</p>
              <Dropdown
                value="All"
                options={plannerDropdownOptions}
                optionLabel="label"
                className="w-full sm:w-auto"
              />
            </div>

            {/* Filtro Status */}
            <div className="px-2.5 py-1 w-full sm:w-auto">
              <p className="label-caps !text-[8px] mb-0.5 tracking-tight">Status</p>
              <Dropdown
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.value)}
                options={statusDropdownOptions}
                optionLabel="label"
                className="w-full sm:w-auto"
              />
            </div>
          </div>

          {/* Botão Export CSV */}
          <Button
            type="button"
            onClick={exportarTabelaCSV}
            severity="secondary"
            className="w-full sm:w-auto flex-shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </Button>

        </div>
      </header>


      

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="kpi-card">
          <span className="kpi-label block mb-2">Total Scope Components</span>
          <div className="flex items-baseline space-x-2">
            <span className="kpi-value">{kpisCalculados.totalItens}</span>
            <span className="text-[10px] font-mono text-industrial-text-muted uppercase">Part Numbers</span>
          </div>
        </div>

        <div className="kpi-card">
          <span className="kpi-label block mb-2">Current Total Delta</span>
          <div className="flex items-baseline space-x-2">
            <span className="kpi-value">{kpisCalculados.totalAfter}</span>
            <span className="text-[10px] font-mono text-industrial-text-muted uppercase">Before: {kpisCalculados.totalBefore}</span>
          </div>
        </div>

        <div className="kpi-card">
          <span className="kpi-label block mb-2">Logistical Lifecycle</span>
          <div className="flex items-baseline space-x-2">
            <span className="kpi-value">
              {((kpisCalculados.supplierCount / (kpisCalculados.totalItens || 1)) * 100).toFixed(0)}%
            </span>
            <span className="text-[10px] font-mono text-industrial-text-muted uppercase">In Supplier Phase</span>
          </div>
        </div>
      </div>

      {/* Tabela Principal e Grafico */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 industrial-card !p-0 overflow-hidden flex flex-col justify-between">
          <div className="px-6 py-4 border-b border-industrial-outline flex flex-col sm:flex-row gap-4 justify-between sm:items-center bg-industrial-surface-high/30">
            <h3 className="section-title">Patrol Item Summary Review (Aggregated)</h3>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-2.5 text-industrial-text-muted z-10" />
              <InputText
                value={globalFilterValue}
                onChange={handleGlobalFilterChange}
                placeholder="Search patrol item..."
                className="pl-8 w-full sm:w-56"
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
              globalFilterFields={['item_patrulha', 'descricao']}
              expandedRows={expandedRows}
              onRowToggle={(e) => setExpandedRows(e.data)}
              rowExpansionTemplate={rowExpansionTemplate}
              dataKey="id"
              pt={{
                root: { className: 'bg-transparent' },
                table: { className: 'w-full text-left border-collapse' },
                 // CORREÇÕES AQUI: Adicionado o seletor 'root' para os elementos abaixo ficarem compatíveis
                thead: { root: { className: 'label-caps bg-industrial-surface-highest/50 border-b border-industrial-outline' } },
                tbody: { root: { className: 'text-xs divide-y divide-industrial-outline/30' } },
                paginator: { root: { className: 'bg-industrial-surface-high/30 border-t border-industrial-outline text-industrial-text p-2 text-xs' } }

              }}
            >
              <Column expander={true} body={expanderTemplate} style={{ width: '3rem' }} pt={{ bodyCell: { className: 'bg-transparent text-center' } }} />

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
                field="status_viabilidade"
                header="Viability" 
                body={(row) => statusViabilidadeTemplate(row.status_viabilidade)}
                sortable
                pt={{
                  headerCell: { className: 'px-6 py-3 font-bold tracking-wider cursor-pointer select-none hover:bg-industrial-surface-highest/30' },
                  bodyCell: { className: 'px-6 py-4 bg-transparent' }
                }}
              />
              <Column 
                field="amt_unit_before" 
                header="Sum Before" 
                body={(row) => formatarMoeda(row.amt_unit_before)}
                sortable
                pt={{
                  headerCell: { className: 'px-6 py-3 font-bold tracking-wider text-right cursor-pointer select-none hover:bg-industrial-surface-highest/30' },
                  bodyCell: { className: 'px-6 py-4 text-right font-mono font-medium text-industrial-text-muted bg-transparent' }
                }}
              />
              <Column 
                field="amt_unit_after" 
                header="Sum After" 
                body={(row) => formatarMoeda(row.amt_unit_after)}
                sortable
                pt={{
                  headerCell: { className: 'px-6 py-3 font-bold tracking-wider text-right cursor-pointer select-none hover:bg-industrial-surface-highest/30' },
                  bodyCell: { className: 'px-6 py-4 text-right font-mono font-bold text-industrial-text bg-transparent' }
                }}
              />
            </DataTable>
          </div>
        </div>

        {/* Historico Grafico Lateral */}
        <div className="space-y-6">
          <div className="industrial-card h-full flex flex-col min-w-0">
            <h3 className="label-caps mb-4">Savings Efficiency Trend</h3>
            <div className="flex-1 w-full h-[220px] min-h-[220px]">
              <ResponsiveContainer width="99%" height={220}>
                <LineChart data={dadosResumidosAgrupados.slice(0, 6).map((d, i) => ({ name: `P${i}`, value: d.amt_unit_after }))}>
                  <Line type="monotone" dataKey="value" stroke="#8ed5ff" strokeWidth={2} dot={{ fill: '#8ed5ff', strokeWidth: 0, r: 3 }} />
                  <XAxis dataKey="name" hide />
                  <YAxis hide />
                  <Tooltip contentStyle={{ backgroundColor: '#171f33', border: '1px solid #3e484f', borderRadius: '2px', fontSize: '10px', color: '#fff' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="pt-4 mt-auto border-t border-industrial-outline flex justify-between items-center">
              <span className="text-[10px] font-bold text-status-success flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" /> OPTIMAL THROUGHPUT
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    );
}  

