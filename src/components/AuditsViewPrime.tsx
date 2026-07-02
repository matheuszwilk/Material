"use client"

import { useState, useRef, useEffect } from 'react';
import { Search, Download, Plus, FileCheck } from 'lucide-react';
import { cn } from '../lib/utils';
import AuditCaptureDialog from './dialogs/AuditCaptureDialog';
import NewAuditDialog from './dialogs/NewAuditDialog';
import ExplosionPackageDialog from './dialogs/ExplosionPackageDialog';
import { ExplosionPackage } from '../models/explosion_package';

import { Patrulha } from '../models/patrulha';

// PrimeReact
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';

import { MultiSelect } from 'primereact/multiselect';
import { FilterMatchMode } from 'primereact/api'; // Importante para o TypeScript




interface AuditsViewProps {
  initialData: Patrulha[];
}


const getUniqueOptions = (dataList: any[], fieldName: string) => {
  const uniqueValues = new Set<string>();

  dataList.forEach((item) => {
    const value = item[fieldName];
    
    // Tratamento para nulo, indefinido ou string vazia
    if (value === undefined || value === null || String(value).trim() === '') {
      uniqueValues.add('OPEN');
    } else if (Array.isArray(value)) {
      // Se for uma estrutura de array
      if (value.length > 0) {
        uniqueValues.add(value[value.length - 1]);
      } else {
        uniqueValues.add('PENDING'); // Fallback padrão original
      }
    } else {
      // Se for uma string ou número normal
      uniqueValues.add(String(value));
    }
  });

  return Array.from(uniqueValues).map(val => ({ label: val, value: val }));
};


const genericFilterFunction = (columnValue: any, filterValue: any) => {
  if (!filterValue || filterValue.length === 0) return true;

  let resolvedValue: string;

  // 1. Se o valor for nulo, indefinido ou apenas espaços vazios, resolve como 'OPEN'
  if (columnValue === undefined || columnValue === null || String(columnValue).trim() === '') {
    resolvedValue = 'OPEN';
  } else if (Array.isArray(columnValue)) {
    // 2. Trata dados estruturados em array pegando o último elemento
    resolvedValue = columnValue.length > 0 ? columnValue[columnValue.length - 1] : 'PENDING';
  } else {
    // 3. Valor padrão convertido para string
    resolvedValue = String(columnValue);
  }

  return filterValue.includes(resolvedValue);
};


export default function AuditsViewPrime({ initialData = [] }: AuditsViewProps) {
  //const [audits, setAudits] = useState(initialData);
  const [audits, setAudits] = useState(() => 
    initialData.map(item => ({
      ...item,
      status: !item.status || item.status.trim() === "" ? "OPEN" : item.status
    }))
  );




  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Patrulha | null>(null);

  // 1. Novo estado para controlar a abertura do Dialog da BOM
  const [selectedBomExplosionItem, setSelectedBomExplosionItem] = useState<ExplosionPackage | Patrulha | null>(null);

  const detailBodyTemplate = (rowData: Patrulha) => {
    return (
      <Button
        type="button"
        text
        className="label-caps !text-brand-primary hover:underline cursor-pointer"
        onClick={(e) => {
          e.stopPropagation(); // Impede que o clique dispare o onRowClick da linha (evita abrir 2x)
          setSelectedItem(rowData);
        }}
      >
        Detail
      </Button>
    );
  };




const [globalFilterValue, setGlobalFilterValue] = useState('');
const [filters, setFilters] = useState({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  status: { value: null, matchMode: FilterMatchMode.IN },
});


const [filteredData, setFilteredData] = useState(initialData); 


const onGlobalFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      let _filters = { ...filters };
      _filters['global'].value = value;

      setFilters(_filters);
      setGlobalFilterValue(value);
    };

    const dt = useRef<any>(null);

    const exportCSV = () => {
      dt.current.exportCSV();
    };





  
  // --- Templates Customizados para as Colunas ---

const statusTemplate = (rowData: Patrulha) => {
  return (
    <span className={cn(
      "badge",
      rowData.status === 'REQUESTED' ? "badge-success" :
      rowData.status === 'NOT POSSIBLE' ? "badge-error" :
      rowData.status === 'PENDING' ? "badge-warning" :
      "badge-warning"
    )}>
      <span className={cn(
        "badge-dot",
        rowData.status === 'PENDING' ? "animate-pulse" : ""
      )} />
      <span>{rowData.status}</span>
    </span>
  );
};


  // 1. Defina o template fora do return
const actionTemplate = (rowData: Patrulha) => (
  <Button
    type="button"
    text
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log("Selecionando item:", rowData); // Debug no console
      setSelectedItem(rowData);
    }}
    className="label-caps !text-brand-primary hover:underline cursor-pointer"
  >
    Detail
  </Button>
);


  // 1. Defina o template fora do return
const actionTemplateBomExplosionPackage = (rowData: Patrulha) => (
  <Button
    type="button"
    text
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation(); // Isola o clique para não interferir em outros botões
      console.log("Abrindo estrutura BOM para o item:", rowData.item);
      setSelectedBomExplosionItem(rowData); // Aciona o novo Dialog
    }}
    className="label-caps !text-status-warning hover:underline cursor-pointer font-bold"
  >
    BOM Struct
  </Button>
);


const createMultiSelectFilter = (fieldName: string, placeholder: string) => {
  const options = getUniqueOptions(audits, fieldName);

  return (filterOptions: any) => (
    <MultiSelect
      value={filterOptions.value}
      options={options}
      onChange={(e) => filterOptions.filterCallback(e.value)}
      optionLabel="label"
      optionValue="value"
      placeholder={placeholder}
      className="p-column-filter text-xs"
      maxSelectedLabels={1}
      style={{ minWidth: '11rem' }}
      panelClassName="text-xs"
      appendTo={typeof document !== 'undefined' ? document.body : undefined}
    />
  );
};




  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      {/* Header e KPIs permanecem iguais */}
      <header className="page-header">
        <div className="space-y-1">
          <div className="flex items-center gap-3 text-brand-primary">
            <FileCheck className="w-5 h-5" />
            <h1 className="page-title">Audit Improvement Inventory</h1>
          </div>
          <p className="page-subtitle">Tracking material efficiency and cost optimization logs.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            className="text-brand-on-primary"
            onClick={() => setIsDialogOpen(true)}
          >
            <Plus className="w-4 h-4" />
            <span>New Audit Patrol</span>
          </Button>
        </div>
      </header>

      {isDialogOpen && <NewAuditDialog onClose={() => setIsDialogOpen(false)} />}
      
   

      {/* Action Bar */}
      <div className="surface-card p-3 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-industrial-text-muted z-10" />
            <InputText
                type="text"
                value={globalFilterValue}
                onChange={onGlobalFilterChange}
                placeholder="Search (Item ID, Org, Status...)"
                className="w-full sm:w-64 pl-10"
            />
          </div>
        </div>
        <Button
          type="button"
          severity="secondary"
          text
          onClick={exportCSV}
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </Button>
      </div>

      {/* Tabela PrimeReact Adaptada */}
      <div className="industrial-card !p-0 overflow-hidden custom-datatable">
        <DataTable 
          dataKey="id"
          ref={dt}
          value={audits}
          paginator 
          rows={5} 
          rowsPerPageOptions={[5, 10, 20, 50]} // Adicione isso para o PrimeReact gerenciar o seletor de linhas
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
          currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries"

          //onRowClick={(e) => setSelectedItem(e.data as Patrulha)}
          filters={filters} // Aplica os filtros
          //onFilter={(e) => setFilters(e.filters)} // Adicione isso para atualizar o estado corretamente
          globalFilterFields={['item', 'organizacao', 'status']} // Define quais campos são pesquisáveis
          emptyMessage="No audits found."
          className="text-xs"
          rowClassName={() => 'hover:bg-industrial-surface-highest/20 transition-colors group cursor-pointer'}
          responsiveLayout="scroll"
          onValueChange={(dadosFiltrados) => setFilteredData(dadosFiltrados)} 
          // Estilização simplificada para manter o look industrial
          pt={{
            headerRow: { className: 'label-caps !bg-industrial-surface-high/50 border-b border-industrial-outline' },
            row: { root: { className: 'border-b border-industrial-outline/30 text-xs' } },
            paginator: { root: { className: 'text-xs py-0' } }
          }}
        >
          <Column field="organizacao" header="Organization" className="px-6 py-4  text-brand-primary" />
          <Column field="item" header="Item ID" className="px-6 py-4 font-mono font-bold text-brand-primary" />
          <Column field="qty_antes" header="Qty Before" className="px-6 py-4 font-mono text-industrial-text-muted" />
          <Column field="qty_depois" header="Qty After" className="px-6 py-4 font-mono text-brand-primary font-bold" />
          <Column field="data_patrulha" header="Request Date" className="px-6 py-4 font-mono text-xs text-industrial-text-muted" />
          <Column field="status" 
            header="Status" 
            body={statusTemplate} className="px-6 py-4"
            filter
            showFilterMenu={true}
            filterElement={createMultiSelectFilter('status', 'All')}
            filterFunction={genericFilterFunction} 
          />
          
          <Column header="Actions" body={actionTemplate} className="px-6 py-4 text-right" />
          <Column header="Bom" body={actionTemplateBomExplosionPackage} className="px-6 py-4 text-right" />
         
        </DataTable>
      </div>



   {/* Dialog de Captura/Edição (Disparado pelo clique na linha) */}
      {selectedItem && (
        <AuditCaptureDialog 
          isOpen={!!selectedItem} 
          onClose={() => setSelectedItem(null)} 
          item={selectedItem}
        />
      )}


      {selectedBomExplosionItem && (
        <ExplosionPackageDialog 
          isOpen={!!selectedBomExplosionItem} 
          item={selectedBomExplosionItem as any} 
          onClose={() => setSelectedBomExplosionItem(null)} 
        />
      )}


    </div>
  );




}

