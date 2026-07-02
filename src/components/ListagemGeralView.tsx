"use client"

import { useState, useRef } from 'react';
import { Search, Download, ClipboardCheck } from 'lucide-react';
import { cn } from '../lib/utils';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ColumnGroup } from 'primereact/columngroup';
import { Row } from 'primereact/row';

import ViabilityEditDialog from './dialogs/ViabilityEditDialog'; // Novo Dialog
import { ListagemGeral } from '../models/listagem_geral';
import { MultiSelect } from 'primereact/multiselect';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { FilterMatchMode } from 'primereact/api'; // Importante para o TypeScript


// Temas do PrimeReact já configurados anteriormente
import "primereact/resources/themes/lara-dark-blue/theme.css"; 
import "primereact/resources/primereact.min.css";


// Função utilitária genérica para extrair valores únicos
const getUniqueOptions = (dataList: any[], fieldName: string) => {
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

const genericFilterFunction = (columnValue: any, filterValue: any) => {
  if (!filterValue || filterValue.length === 0) return true;

  // Trata dados estruturados em array pegando o último elemento
const resolvedValue = Array.isArray(columnValue)
    ? (columnValue.length > 0 ? columnValue[columnValue.length - 1] : 'PENDING')
    : String(columnValue);

  return filterValue.includes(resolvedValue);
};



export default function ListagemGeralView({ initialData = [] }) {
  const [data, setData] = useState(initialData);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [globalFilterValue, setGlobalFilterValue] = useState('');
  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    organizacao: { value: null, matchMode: FilterMatchMode.IN },
    item_patrulha: { value: null, matchMode: FilterMatchMode.IN },
    status_patrulha: { value: null, matchMode: FilterMatchMode.IN },
    status_viabilidade: { value: null, matchMode: FilterMatchMode.IN },
  
  });
  const [filteredData, setFilteredData] = useState(initialData); 

  const dt = useRef<any>(null);
console.log("entrou no componente ListagemGeralView");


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



  // 1. Defina o template fora do return
const actionTemplateListagemGeral = (rowData: ListagemGeral) => (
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


  // Template para mostrar o último status do Array com segurança contra NULL

const statusViabilidade = (rowData: ListagemGeral) => {
  const status = rowData.status_viabilidade;

  // Se for nulo ou vazio, renderiza um fallback cinza amigável
  if (!status) {
    return (
      <span className="badge badge-neutral">
        <span className="badge-dot" />
        <span>Open</span>
      </span>
    );
  }

  return (
    <span className={cn(
      "badge",
      status === 'APPROVED' ? "badge-success" :
      status === 'REJECTED' ? "badge-error" :
      "badge-warning"
    )}>
      <span className={cn(
        "badge-dot",
        status === 'ANALISYS' ? "animate-pulse" : ""
      )} />
      <span>{status}</span>
    </span>
  );
};

const statusPatrulha = (rowData: ListagemGeral) => {
  return (
    <span className={cn(
      "badge",
      rowData.status_patrulha === 'REQUESTED' ? "badge-success" :
      rowData.status_patrulha === 'NOT POSSIBLE' ? "badge-error" :
      "badge-warning"
    )}>
      <span className={cn(
        "badge-dot",
        rowData.status_patrulha === 'PENDING' ? "animate-pulse" : ""
      )} />
      <span>{rowData.status_patrulha}</span>
    </span>
  );
};




const onGlobalFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    let _filters = { ...filters };
    (_filters['global'] as any).value = value;
    setFilters(_filters);
    setGlobalFilterValue(value);
    
  };

console.log("INDO PARA RETURN LISTAGEM GERAL:")



// 1. Crie os templates de formatação de moeda antes do return do seu componente
const formatarMoedaTemplate = (rowData: any, field: string) => {
  const valor = rowData[field];
  if (valor === null || valor === undefined || isNaN(valor)) {
    return <span className="font-mono text-industrial-text-muted">0,00</span>;
  }
  
  // Converte para float e formata com ponto nos milhares e vírgula nos decimais
  const numero = typeof valor === 'string' ? parseFloat(valor) : valor;
  
  // Estilização condicional opcional para destacar os subtitais
  const isAfterField = field.includes('after');
  const corTexto = isAfterField ? 'text-status-success font-bold' : 'text-status-warning font-medium';

  return (
    <span className={`font-mono text-right block w-full ${corTexto}`}>
      {numero.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
    </span>
  );
};


const renderFooterGroup = () => {
  // 1. Calcula a soma dos campos numéricos baseando-se apenas nos dados visíveis (filtrados)
  const somarCampo = (campo: string) => {
    return filteredData.reduce((acc, item) => {
      const val = Number(item[campo]);
      return acc + (!isNaN(val) ? val : 0);
    }, 0);
  };

  const totalQtyAntes = somarCampo('qty_before_assy');
  const totalQtyDepois = somarCampo('qty_after_assy');

  return (
    <ColumnGroup>
      <Row>
        {/* Coluna 1 (Organização): Mostra a contagem de linhas filtradas */}
        <Column frozen
          footer="Rows:" 
          className="text-left font-bold border-t border-industrial-outline text-xs text-industrial-text px-2 py-2" 
        />
        <Column  frozen
          footer={filteredData.length} 
          className="text-left font-bold border-t border-industrial-outline text-xs text-industrial-text px-2 py-2" 
        />
        
        {/* Colunas vazias para manter o alinhamento da tabela */}
        <Column frozen footer="" className="border-t border-industrial-outline" />
        <Column frozen footer="" className="border-t border-industrial-outline" />
        <Column frozen footer="" className="border-t border-industrial-outline" />
        <Column footer={totalQtyAntes}  className="text-xs px-4 py-3 border-t border-industrial-outline" />
        <Column footer={totalQtyDepois} className="text-xs px-4 py-3 border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />
        <Column footer="" className="border-t border-industrial-outline" />

        {/* EXEMPLO: Se você quiser mostrar a soma de Qty Antes e Qty Depois */}
        {/* (Certifique-se de alinhar a posição exata conforme a ordem das suas colunas JSX) */}
        {/* <Column footer={totalQtyAntes} className="font-mono font-bold text-brand-primary" /> */}
        {/* <Column footer={totalQtyDepois} className="font-mono font-bold text-brand-primary" /> */}

        {/* Coluna de Ações (Última) fica em branco */}
        <Column footer="" className="border-t border-industrial-outline" />
      </Row>
    </ColumnGroup>
  );
};






  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <header className="page-header">
        <div className="space-y-1">
          <div className="flex items-center gap-3 text-brand-primary">
            <ClipboardCheck className="w-5 h-5" />
            <h1 className="page-title">List Item View</h1>
          </div>
          <p className="page-subtitle">List with details and status of the items</p>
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
            placeholder="Search Org,Assy,Item..."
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
          rows={5}  
          paginator
          rowsPerPageOptions={[5, 10, 20, 50]} // Adicione isso para o PrimeReact gerenciar o seletor de linhas
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
          currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries"

          scrollable
          filters={filters}
          globalFilterFields={['organizacao', 'item_patrulha', 'item']}
          //onRowClick={(e) => setSelectedItem(e.data)}
          rowClassName={() => 'hover:bg-industrial-surface-highest/20 cursor-pointer transition-colors group'}
          className="text-xs table-layout-fixed"
          pt={{
            headerRow: { className: 'label-caps !bg-industrial-surface-high/50 border-b border-industrial-outline text-xs' },
            //row: { className: 'border-b border-industrial-outline/30 ' },
            // ADICIONE ESTA LINHA PARA CONTROLAR O PADDING DE TODAS AS CÉLULAS:
          }}


          // 1. Vincula o grupo de rodapé estruturado
           footerColumnGroup={renderFooterGroup()} 

  // 2. Captura os dados em tempo real sempre que o usuário filtra ou busca algo
            onValueChange={(dadosFiltrados) => setFilteredData(dadosFiltrados)} 
        >


          <Column frozen field="organizacao" header="Org"  
              className="px-2 py-4 text-xs text-brand-primary w-[5%] truncate" 
              filter 
              showFilterMenu={true} 
              filterElement={createMultiSelectFilter('organizacao', 'All')} 
              filterFunction={genericFilterFunction}
            />
          
          
          <Column frozen field="item_patrulha" header="Assy" 
              className="px-4 py-4 font-mono font-bold text-brand-primary"  
              filter 
              showFilterMenu={true} 
              filterElement={createMultiSelectFilter('item_patrulha', 'All')} 
              filterFunction={genericFilterFunction}
          />
          <Column frozen field="parent" header="Parent" className="text-xs px-4 py-3"  />
          <Column frozen field="item" header="Component" className="text-xs px-4 py-3"  />
          
          <Column field="nivel" header="Level" className="text-xs px-4 py-3"  />
          

          <Column field="qty_before_assy" header="Qty Bef Assy" className="text-xs px-4 py-3"  />
          <Column field="qty_after_assy" header="Qty Aft Assy" className="text-xs px-4 py-3"  />
          
          <Column field="qpa_before" header="Qpa Before" className="text-xs px-4 py-3"  />
          <Column field="qpa_after" header="Qpa After" className="text-xs px-4 py-3"  />
          
          <Column field="price_before" header="Price Before" className="text-xs px-4 py-3"  
              body={(rowData) => formatarMoedaTemplate(rowData, 'price_before')}
          />
          
          <Column field="price_after" header="Price After" className="text-xs px-4 py-3"  
              body={(rowData) => formatarMoedaTemplate(rowData, 'price_after')}
          />
          
          
          
          
          <Column field="data_patrulha" header="Date Request" className="px-4 py-3 font-mono text-xs text-industrial-text-muted  w-[10%] truncate"  />
          
          
          <Column field="status_patrulha" header="Status Request" 
              body={statusPatrulha}  
              className="text-xs px-4 py-3"
              filter
              showFilterMenu={true} 
              filterElement={createMultiSelectFilter('status_patrulha', 'All')} 
              filterFunction={genericFilterFunction}
               
          />
          
          <Column field="status_viabilidade" header="Status Viability" 
              body={statusViabilidade}  
              filter
              showFilterMenu={true} 
              filterElement={createMultiSelectFilter('status_viabilidade', 'All')} 
              filterFunction={genericFilterFunction}
          />
    
          
          
          
          <Column field="data_viabilidade" header="Date Viability" className="px-4 py-3 font-mono text-xs text-industrial-text-muted   w-[10%] truncate"  />
      

          <Column 
            field="comments_patrulha" 
            header="Request" 
            body={(rowData) => (
              <div className="text-xs max-w-[200px] truncate" title={rowData.comments_patrulha}>
                {rowData.comments_patrulha}
              </div>
            )}
          />
         
          
          
          <Column 
            field="comments_viabilidade" 
            header="Comments Viability" 
            body={(rowData) => (
              <div className="text-xs max-w-[250px] truncate" title={rowData.comments_viabilidade}>
                {rowData.comments_viabilidade}
              </div>
            )}
          />
          
        
        </DataTable>
      </div>

    </div>
  );
}
