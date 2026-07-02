"use client"

import { useState, useEffect } from 'react';
import { getBomExplosionPackage } from '@/src/app/bom/actions';
import { ExplosionPackage } from '../../models/explosion_package'; // ou Patrulha
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';

interface ExplosionPackageDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item: ExplosionPackage; // Recebe o objeto completo da linha
}

export default function ExplosionPackageDialog({ isOpen, item, onClose }: ExplosionPackageDialogProps) {
  const [components, setComponents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadExplosionPackage() {
      if (!item) return;
      setLoading(true);
      
      // Executa a busca baseada na chave composta
      const res = await getBomExplosionPackage(item.organizacao, item.item);
      if (res.success) {
        setComponents(res.data || []);
      }
      setLoading(false);
    }
    
    if (isOpen) loadExplosionPackage();
  }, [isOpen, item]);

  if (!isOpen) return null;

// TEMPLATES VISUAIS PARA MANTER O PADRÃO INDUSTRIAL
  const descriptionTemplate = (rowData: ExplosionPackage) => (
    <div className="max-w-xs truncate text-industrial-text text-[10px]" title={rowData.descricao}>
      {rowData.descricao}
    </div>
  );

  const supplyTemplate = (rowData: ExplosionPackage) => (
    <span className="uppercase text-[9px] text-status-warning font-sans font-bold">
      {rowData.supply_type}
    </span>
  );

  const dialogHeader = (
    <div className="space-y-1">
      <span className="text-brand-primary font-bold uppercase tracking-wider block">BOM Explosion Package</span>
      <span className="text-[10px] text-industrial-text-muted">Org: {item.organizacao} | Parent Item: {item.item}</span>
    </div>
  );

  return (
    <Dialog
      visible={isOpen}
      onHide={onClose}
      header={dialogHeader}
      modal
      dismissableMask
      className="w-[95vw] md:w-[64rem] text-industrial-text font-mono text-xs"
      contentClassName="!p-0"
    >
      {/* Container da Tabela PrimeReact */}
      <div className="p-6 overflow-x-auto">
         <DataTable
              value={components} 
              loading={loading}
              emptyMessage="No subcomponents found for this package."
              paginator 
              rows={10} 
              rowsPerPageOptions={[10, 20, 50]}
              responsiveLayout="scroll"
              pt={{
                headerRow: { className: 'label-caps !bg-industrial-surface-high/50 border-b border-industrial-outline text-[9px] tracking-wider' },
                row:  { root: { className: 'border-b border-industrial-outline/30 hover:bg-industrial-surface-highest/20 transition-colors' }},
                paginator:  { root: { className: '!bg-industrial-surface border-t border-industrial-outline/40 !text-industrial-text text-[11px] py-1' }}
              }}
            >
              {/* APLICADO FORÇADO TEXT-[10PX] EM CADA UMA DAS COLUNAS ABAIXO */}
              <Column 
                field="organizacao" 
                header="Org" 
                pt={{ bodyCell: { className: 'px-4 py-2 text-industrial-text-muted text-[10px]' } }}
              />
              <Column 
                field="modelo" 
                header="Model" 
                pt={{ bodyCell: { className: 'px-4 py-2 text-industrial-text-muted text-[10px]' } }}
              />
              <Column 
                field="parent"
                header="Parent"
                pt={{ bodyCell: { className: 'px-4 py-2 font-bold text-[10px]' } }}
              />
              <Column 
                field="item"
                header="Item"
                pt={{ bodyCell: { className: 'px-4 py-2 font-bold text-brand-primary text-[10px]' } }}
              />
              <Column 
                field="descricao" 
                header="Description" 
                body={descriptionTemplate}
                pt={{ bodyCell: { className: 'px-4 py-2 text-[10px]' } }}
              />
              <Column 
                field="qpa" 
                header="QPA" 
                align="right" 
                pt={{ bodyCell: { className: 'px-4 py-2 font-mono font-bold text-right text-[10px]' } }}
              />
              <Column 
                field="supply_type" 
                header="Supply" 
                align="center" 
                body={supplyTemplate}
                pt={{ bodyCell: { className: 'px-4 py-2 text-center text-[10px]' } }}
              />
              <Column 
                field="class_code" 
                header="Class" 
                align="right" 
                pt={{ bodyCell: { className: 'px-4 py-2 font-mono text-right text-industrial-text-muted text-[10px]' } }}
              />
          </DataTable>


      </div>
    </Dialog>
  );
}
