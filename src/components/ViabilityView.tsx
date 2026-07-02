"use client"

import { useState, useRef, useMemo } from 'react';
import { Search, Download, FileCheck, ClipboardCheck } from 'lucide-react';
import { cn } from '../lib/utils';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import ViabilityEditDialog from './dialogs/ViabilityEditDialog'; // Novo Dialog
import { Viabilidade } from '../models/viabilidade';

// Temas do PrimeReact já configurados anteriormente
import "primereact/resources/themes/lara-dark-blue/theme.css"; 
import "primereact/resources/primereact.min.css";
import { MultiSelect } from 'primereact/multiselect';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { FilterMatchMode } from 'primereact/api'; // Importante para o TypeScript




// Função utilitária genérica para extrair valores únicos
const getUniqueOptionsOld = (dataList: any[], fieldName: string) => {
  const uniqueValues = new Set<string>();

  dataList.forEach((item) => {
    const value = item[fieldName];
    
    if (value !== undefined && value !== null) {
      // Se for uma estrutura de array (como status_viabilidade)
      if (Array.isArray(value)) {
        if (value.length > 0) {
          uniqueValues.add(value[value.length - 1]);
        } else {
          uniqueValues.add('PENDING'); // Fallback padrão
        }
      } else {
        // Se for uma string ou número normal (como organizacao, item)
        uniqueValues.add(String(value));
      }
    }
  });

  return Array.from(uniqueValues).map(val => ({ label: val, value: val }));
};
const genericFilterFunctionOld = (columnValue: any, filterValue: any) => {
  if (!filterValue || filterValue.length === 0) return true;

  // Trata dados estruturados em array pegando o último elemento
const resolvedValue = Array.isArray(columnValue)
    ? (columnValue.length > 0 ? columnValue[columnValue.length - 1] : 'PENDING')
    : String(columnValue);

  return filterValue.includes(resolvedValue);
};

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




export default function ViabilityView({ initialData = [] }) {
  
//const [data, setData] = useState(initialData);

const [data, setData] = useState(() => 
    initialData.map(item => ({
      ...item,
      status: !item.status || item.status.trim() === "" ? "OPEN" : item.status
    }))
  );

 
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [globalFilterValue, setGlobalFilterValue] = useState('');
  
  const dt = useRef<any>(null);



 const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    //organizacao: { svalue: null, matchMode: FilterMatchMode.IN },
    status: { value: null, matchMode: FilterMatchMode.IN },
   
    
  });




const [filteredData, setFilteredData] = useState(initialData); 



  // 1. Defina o template fora do return
const actionTemplateViability = (rowData: Viabilidade) => (
  <Button
    type="button"
    text
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log("Selecionando item:", rowData); // Debug no console
      setSelectedItem(rowData);
    }}
  >
    <FileCheck className="w-4 h-4" />
    <span>Detail</span>
  </Button>
);


// Template atualizado para ler o status em formato de texto simples (String)
const statusViabilidade = (rowData: Viabilidade) => {
  const status = rowData.status;

  // Se for nulo ou vazio, renderiza um fallback neutro amigável
  if (!status) {
    return (
      <span className="badge badge-neutral">
        <span className="badge-dot" />
        <span>OPEN</span>
      </span>
    );
  }

  return (
    <span className={cn(
      "badge",
      status === 'APPROVED' ? "badge-success" :
      status === 'REJECTED' ? "badge-error" :
      status === 'ANALISYS' ? "badge-warning" :
      status === 'OPEN'     ? "badge-info" : // Cor para OPEN
      "badge-neutral" // Fallback caso venha algo inesperado
    )}>
      <span className={cn(
        "badge-dot",
        status === 'ANALISYS' && "animate-pulse"
      )} />
      <span>{status}</span>
    </span>
  );
};




const createMultiSelectFilter = (fieldName: string, placeholder: string) => {
  const options = getUniqueOptions(data, fieldName);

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
      appendTo={typeof document !== "undefined" ? document.body : undefined}
    />
  );
};








const onGlobalFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    let _filters = { ...filters };
    (_filters['global'] as any).value = value;
    setFilters(_filters);
    setGlobalFilterValue(value);
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <header className="page-header">
        <div className="space-y-1">
          <div className="flex items-center gap-3 text-brand-primary">
            <ClipboardCheck className="w-5 h-5" />
            <h1 className="page-title">Supplier Visibility</h1>
          </div>
          <p className="page-subtitle">Technical analysis of improvement suggestions (ECO).</p>
        </div>
      </header>

      {/* Action Bar */}
      <div className="surface-card p-3 flex flex-wrap justify-between items-center gap-3">
        <div className="relative w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-industrial-text-muted z-10" />
          <InputText
            type="text"
            value={globalFilterValue}
            onChange={onGlobalFilterChange}
            placeholder="Search Item, Supplier or ECO..."
            className="w-full sm:w-64 pl-10"
          />
        </div>
        <Button type="button" severity="secondary" onClick={() => dt.current.exportCSV()} className="w-full sm:w-auto">
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </Button>
      </div>

      <div className="industrial-card !p-0 overflow-hidden">
        <DataTable 
          dataKey="id"          
          ref={dt}
          value={data}
          rows={4}  
          paginator
          rowsPerPageOptions={[5, 10, 20, 50]} // Adicione isso para o PrimeReact gerenciar o seletor de linhas
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
          currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries"

          scrollable
           
          resizableColumns 
          columnResizeMode="expand"
          
          filters={filters}
          globalFilterFields={['item', 'supplier', 'eco','status']}
          //onRowClick={(e) => setSelectedItem(e.data)}
          rowClassName={() => 'hover:bg-industrial-surface-highest/20 cursor-pointer transition-colors group'}
          className="text-xs"
          pt={{
            headerRow: { className: 'label-caps !bg-industrial-surface-high/50 border-b border-industrial-outline' },
            //row: { className: 'border-b border-industrial-outline/30 ' },
            // ADICIONE ESTA LINHA PARA CONTROLAR O PADDING DE TODAS AS CÉLULAS:
          }}

           // 2. Captura os dados em tempo real sempre que o usuário filtra ou busca algo
          onValueChange={(dadosFiltrados) => setFilteredData(dadosFiltrados)} 
 

        >
          <Column frozen field="organizacao" header="Organization"  className="px-4 py-4  text-brand-primary" />
          <Column frozen field="item" header="Item" className="px-4 py-4 font-mono font-bold text-brand-primary"  />
          <Column field="wo" header="Wo" className="px-2 py-2 text-xs" />
          <Column field="etd" header="Etd" className="px-2 py-2 font-mono text-xs text-industrial-text-muted" />
          <Column field="qty_shipment" header="Qty" className="px-2 py-2 text-xs" />
          
          <Column field="comments" header="Response" className="px-4 py-2 text-xs" />
          
         <Column 
            field="status" 
            header="Status Viability" 
            body={statusViabilidade}  
            filter
            showFilterMenu={true}
            filterElement={createMultiSelectFilter('status', 'All')}
            filterFunction={genericFilterFunction} 
          />

             


          {/* APENAS ESTA COLUNA DE AÇÃO NO FINAL */}
          <Column header="Actions" body={actionTemplateViability}   />
          
          
          <Column field="po" header="Po" className="px-2 py-2 text-xs" />
          <Column field="bl" header="Bl" className="px-2 py-2 text-xs" />
          <Column field="cntr" header="Cntr" className="px-2 py-2 text-xs" />
          
          <Column field="data_patrulha" header="Date Request" className="px-4 py-3 font-mono text-xs text-industrial-text-muted"  />
          <Column field="eco" header="ECO Num"className="px-4 py-3"  />
         
        </DataTable>
      </div>

      {selectedItem && (
        <ViabilityEditDialog 
          isOpen={!!selectedItem} 
          item={selectedItem} 
          onClose={() => setSelectedItem(null)} 
        />
      )}
    </div>
  );
}
