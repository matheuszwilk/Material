"use client"

import { useState, useEffect } from 'react';
import { Image as ImageIcon, Trash2, Hash, Building2, PackageCheck, Save, Ban } from 'lucide-react';
import { Viabilidade } from '../../models/viabilidade';
import { updateViability, resetViabilityFields } from '@/src/app/viability/actions';

import { Stepper } from 'primereact/stepper';
import { StepperPanel } from 'primereact/stepperpanel';
import React, { useRef } from 'react';
import { Image } from 'primereact/image';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';


interface ViabilityEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item: Viabilidade | null; // Vinculado diretamente ao seu modelo oficial
}

const sanitizePath = (p: string) => p.replace(/{|}|"/g, '').trim();

export default function ViabilityEditDialog({ isOpen, item, onClose }: ViabilityEditDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Estados para capturar os novos inputs da tela do Fornecedor
  const [supplierEco, setSupplierEco] = useState('');
  const [supplierComments, setSupplierComments] = useState('');
  const [supplierStatus, setSupplierStatus] = useState<'APPROVED' | 'REJECTED' | 'ANALISYS' | 'OPEN'| 'WAITING'>('OPEN');

  const stepperRef = useRef<any>(null);


  const [formData, setFormData] = useState({
    id: '',
    organizacao: '',
    item: '',
    descricao: '',
    planner: '',
    supplier: '',
    qty_antes: '',
    qty_depois: '',
    foto_antes: [] as string[],
    foto_depois: [] as string[],
    data_patrulha: '',
    status_patrulha: '',
    status: '',
    comments: '', // Guardará o histórico consolidado em string para exibição
    wo: '',
    etd: '',
    qty_shipment: '',
    po: '',
    bl: '',
    cntr: '',
    eco: '',
    eco_apply: '',
    data_mov:''
    
  });

  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (isOpen && item) {
      console.log("DEBUG - Dados que chegaram no item:", item);
      
      const rawAntes = item.foto_antes || [];
      const rawDepois = item.foto_depois || [];

      // Converte o histórico antigo se ele vier como array do Postgres
      const historicoObs = Array.isArray(item.comments) 
        ? item.comments.join('\n') 
        : String(item.comments || '');



      setFormData({
        id: String(item.id || ''),
        organizacao: item.organizacao || '',
        item: item.item || '',
        descricao: item.descricao || '',
        planner: item.planner || '',
        supplier: item.supplier || '',
        qty_antes: String(item.qty_antes || ''),
        qty_depois: String(item.qty_depois || ''),
        foto_antes: Array.isArray(rawAntes) ? rawAntes : [rawAntes],
        foto_depois: Array.isArray(rawDepois) ? rawDepois : [rawDepois],
        data_patrulha: item.data_patrulha ? new Date(item.data_patrulha).toLocaleDateString('pt-BR') : '',
        status_patrulha: item.status_patrulha || 'PENDING',
        wo: item.wo || '',
        etd:item.etd || '',
        qty_shipment: item.qty_shipment || '',
        po: item.po || '',
        bl: item.bl || '',
        cntr: item.cntr || '',
        eco: item.eco || '',
        eco_apply: item.eco_apply || '',
        data_mov:item.data_mov || '',
        //status: Array.isArray(item.status) ? item.status : [],
        status: item.status,
        comments: item.comments
      });

      setSupplierEco(item.eco || '');
     
      
      if (Array.isArray(item.status) && item.status.length > 0) {
        const lastStatus = item.status[item.status.length - 1];
        if (lastStatus === 'APPROVED' || lastStatus === 'REJECTED' || lastStatus === 'ANALISYS'  || lastStatus === 'OPEN') {
          setSupplierStatus(lastStatus as any);
        }
      }
    }
  }, [isOpen, item]);

  const handleResetCampos = async () => {
    setIsDeleting(true);
    try {
      const supplierName = formData.supplier || 'SUPPLIER_PORTAL';
      const result = await resetViabilityFields(Number(formData.id), supplierName);
      
      if (result.success) {
        alert("Campos de viabilidade limpos com sucesso!");
        setSupplierEco('');
        setSupplierComments('');
        setSupplierStatus('WAITING');
        onClose();
      } else {
        alert("Erro ao limpar campos: " + result.error);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  const handleSupplierSubmit = async () => {
      //alert("Chamando submit.");
      //alert(formData.comments)
    
    if (!formData.comments || !formData.comments.trim()) {
    alert("Por favor, adicione uma observação técnica antes de salvar.");
    return;
  }
    setIsSubmitting(true);
    try {
      // Ajustado exatamente para casar com os tipos esperados pelo seu Server Action
      const res = await updateViability({
        id: Number(formData.id),
        wo: formData.wo,
        etd: formData.etd,
        qty_shipment: formData.qty_shipment,
        po: formData.po,
        bl: formData.bl,
        cntr: formData.cntr,
        eco: formData.eco,
        eco_apply: formData.eco_apply,
        status: formData.status,
        data_mov: formData.data_mov,
        comments: formData.comments, // Nome correto do parâmetro mapeado na sua action
        supplierName: formData.supplier || 'System Supplier'
      });

      if (res.success) {
        alert("Viabilidade técnica atualizada com sucesso!");
        setFormData({ ...formData, comments: '' }); 
        onClose();
      } else {
        alert("Erro ao salvar: " + res.error);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !item) return null;

  const statusViabilityOptions = [
    { label: 'OPEN', value: 'OPEN' },
    { label: 'ANALISYS', value: 'ANALISYS' },
    { label: 'APPROVED', value: 'APPROVED' },
    { label: 'REJECTED', value: 'REJECTED' },
  ];



const renderPhotoViewSection = (title: string, photos: string[] | string) => {
  // Processamento da lista idêntico ao anterior para manter a compatibilidade
  const list = Array.isArray(photos) 
    ? photos 
    : (typeof photos === 'string' && photos.startsWith('{') 
        ? photos.replace(/{|}/g, '').split(',').map(s => s.replace(/"/g, '').trim())
        : []);

  return (
    <div className="space-y-3">
      {/* Título simplificado (sem botão de adicionar) */}
      <div className="flex justify-between items-center">
        <h4 className="label-caps text-brand-primary">{title}</h4>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {list.map((photo, index) => {
          const cleanPath = sanitizePath(photo);
          const imgSrc = cleanPath.startsWith('data:') 
            ? cleanPath 
            : `/api/images/${cleanPath}`;

          return (
            <div key={index} className="aspect-square relative group bg-industrial-bg border border-industrial-outline rounded-lg overflow-hidden shadow-sm flex items-center justify-center">
              
              {/* PrimeReact Image apenas com Preview (sem botão de lixeira) */}
              <Image 
                src={imgSrc} 
                alt="Visualização Auditoria" 
                preview // Mantém a opção de expandir ao clicar
                className="w-full h-full flex items-center justify-center"
                imageClassName="w-full h-full object-contain min-h-[100px] min-w-[100px] transition-transform group-hover:scale-[1.02]" 
                indicatorIcon={<i className="pi pi-search text-sm text-industrial-text"></i>}
              />
              
            </div>
          );
        })}
        
        {/* Estado vazio simplificado */}
        {list.length === 0 && (
          <div className="aspect-square bg-industrial-surface-high/30 border border-dashed border-industrial-outline/50 rounded-lg flex items-center justify-center text-industrial-text-muted col-span-1">
            <div className="flex flex-col items-center justify-center text-center p-2">
              <ImageIcon className="w-5 h-5 mb-1 opacity-40" />
              <span className="text-[9px] uppercase font-bold tracking-tight">Sem Fotos</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


  const dialogHeader = (
    <div className="flex items-center gap-2">
      <Hash className="w-4 h-4 text-brand-primary" />
      <span className="font-mono text-xs font-bold text-industrial-text-muted">SUPPLIER VIABILITY REVIEW</span>
    </div>
  );

  const dialogFooter = (
    <div className="flex flex-wrap justify-end gap-3 items-center">

      {/* Lógica do Botão Reset (Red) */}
      {!showConfirm ? (
        <Button
          type="button"
          severity="danger"
          onClick={() => setShowConfirm(true)}
          disabled={isSubmitting || !formData.id}
        >
          <Trash2 className="w-4 h-4" />
          <span>Reset</span>
        </Button>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border border-status-error/30 bg-status-error/10 px-4 py-1 animate-in fade-in zoom-in-95">
          <span className="text-[9px] text-status-error font-mono font-bold uppercase">Reset fields?</span>
          <Button
            type="button"
            severity="danger"
            onClick={handleResetCampos}
            disabled={isDeleting}
          >
            {isDeleting ? "Clearing..." : "Yes"}
          </Button>
          <button
            type="button"
            onClick={() => setShowConfirm(false)}
            className="text-industrial-text-muted hover:text-industrial-text text-[9px] font-bold uppercase font-mono px-1"
          >
            No
          </button>
        </div>
      )}

      {/* Botão Cancel */}
      <Button
        type="button"
        severity="secondary"
        onClick={onClose}
      >
        <Ban className="w-4 h-4" />
        <span>Cancel</span>
      </Button>

      {/* Botão Save Decisions (Brand Primary) */}
      <Button
        type="button"
        onClick={handleSupplierSubmit}
        disabled={isSubmitting}
      >
        <Save className="w-4 h-4" />
        <span>{isSubmitting ? 'Saving...' : 'Update'}</span>
      </Button>

    </div>
  );

  return (
    <Dialog
      visible={isOpen}
      onHide={onClose}
      header={dialogHeader}
      footer={dialogFooter}
      modal
      dismissableMask
      className="w-[95vw] md:w-[56rem] text-industrial-text"
      contentClassName="!p-0"
    >

        {/* Form Content */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto">
          
          {/* Esquerda: Dados e Inputs */}
          <div className="md:col-span-7 space-y-4 font-mono text-xs border-l border-industrial-outline/20 pl-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="label-caps block text-industrial-text-muted flex items-center gap-1"><Building2 className="w-3 h-3"/> Org</span>
                <InputText type="text" value={formData.organizacao} disabled className="w-full bg-industrial-surface-high/40 border border-industrial-outline/30 rounded-lg p-1.5 text-industrial-text-muted cursor-not-allowed" />
              </div>
              <div>
                <span className="label-caps block text-industrial-text-muted flex items-center gap-1"><PackageCheck className="w-3 h-3"/> Item</span>
                <InputText type="text" value={formData.item} disabled className="w-full bg-industrial-surface-high/40 border border-industrial-outline/30 rounded-lg p-1.5 text-brand-primary font-bold cursor-not-allowed" />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <span className="label-caps block text-industrial-text-muted">Qty Before</span>
                <InputText type="text" value={formData.qty_antes} disabled className="w-full bg-industrial-surface-high/40 border border-industrial-outline/30 rounded-lg p-1.5 cursor-not-allowed" />
              </div>
              <div>
                <span className="label-caps block text-industrial-text-muted">Qty After</span>
                <InputText type="text" value={formData.qty_depois} disabled className="w-full bg-industrial-surface-high/40 border border-industrial-outline/30 rounded-lg p-1.5 cursor-not-allowed" />
              </div>
              <div>
                <span className="label-caps block text-industrial-text-muted">Date Req</span>
                <InputText type="text" value={formData.data_patrulha} disabled className="w-full bg-industrial-surface-high/40 border border-industrial-outline/30 rounded-lg p-1.5 cursor-not-allowed" />
              </div>
              <div>
                <span className="label-caps block text-industrial-text-muted">Status Req</span>
                <InputText type="text" value={formData.status_patrulha} disabled className="w-full bg-industrial-surface-high/40 border border-industrial-outline/30 rounded-lg p-1.5 cursor-not-allowed" />
              </div>
            </div>

            

            {/* Inputs do Fornecedor */}
            <div className="mt-4 pt-4 border-t border-brand-primary/20 bg-brand-primary/5 p-1 rounded-xl border border-brand-primary/10 w-full">
              <Stepper ref={stepperRef}>
                
                {/* STEP 1: Shipment */}
                <StepperPanel header="Transit">
                  <div className="space-y-3 pt-2 w-full block">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 w-full">
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">WO</label>
                        <InputText
                          type="text"
                          value={formData.wo || ''} // 🌟 Garantia contra null
                          onChange={(e) => setFormData({ ...formData, wo: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">ETD</label>
                        <InputText
                          type="date"
                          value={formData.etd}
                          onChange={(e) => setFormData({ ...formData, etd: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">QTY Shipment</label>
                        <InputText
                          type="number"
                          value={formData.qty_shipment}
                          onChange={(e) => setFormData({ ...formData, qty_shipment: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">PO</label>
                        <InputText
                          type="text"
                          value={formData.po}
                          onChange={(e) => setFormData({ ...formData, po: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">BL</label>
                        <InputText
                          type="text"
                          value={formData.bl}
                          onChange={(e) => setFormData({ ...formData, bl: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">CNTR</label>
                        <InputText
                          type="text"
                          value={formData.cntr}
                          onChange={(e) => setFormData({ ...formData, cntr: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                    </div>

                    {/* Footer Step 1 - Compacto e colado à direita */}
                    <div className="w-full flex justify-end items-center pt-1.5 border-t border-industrial-outline/20 mt-2">
                      <Button
                        type="button"
                        onClick={() => stepperRef.current.nextCallback()}
                        className="w-20 flex-shrink-0"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </StepperPanel>

                {/* STEP 2: Eco */}
                <StepperPanel header="Eco">
                  <div className="space-y-3 pt-2 w-full block">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full">
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">ECO Number</label>
                        <InputText
                          type="text"
                          value={formData.eco}
                          onChange={(e) => setFormData({ ...formData, eco: e.target.value })}
                          placeholder="Ex: ECO-2026-XYZ"
                          className="w-full font-bold"
                        />
                      </div>
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">ECO Apply</label>
                        <InputText
                          type="text"
                          value={formData.eco_apply}
                          onChange={(e) => setFormData({ ...formData, eco_apply: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                    </div>

                  {/* Footer Step 2 - Extremos com altura reduzida */}
                    <div className="w-full flex justify-between items-center pt-1.5 border-t border-industrial-outline/20 mt-2">
                      <Button
                        type="button"
                        severity="secondary"
                        onClick={() => stepperRef.current.prevCallback()}
                        className="w-20 flex-shrink-0"
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        onClick={() => stepperRef.current.nextCallback()}
                        className="w-20 flex-shrink-0"
                      >
                        Next
                      </Button>
                    </div>

                  </div>  
                </StepperPanel>

                {/* STEP 3: Status */}
                <StepperPanel header="Status">
                  <div className="space-y-3 pt-2 w-full block">
                    {/* Alterado para grid-cols-1 em mobile e grid-cols-2 em telas maiores */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full">  
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">Status Viability</label>
                        <Dropdown
                            // 🌟 CORREÇÃO: Se for array, pega o último item inserido. Se não, usa fallback seguro.
                            value={
                              Array.isArray(formData.status)
                                ? (formData.status[formData.status.length - 1] || "OPEN")
                                : (formData.status || "OPEN")
                            }
                            onChange={(e) => setFormData(prev => ({ ...prev, status: e.value }))}
                            options={statusViabilityOptions}
                            optionLabel="label"
                            className="w-full font-bold"
                        />
                      </div>
                      <div>
                        <label className="label-caps block mb-1 text-industrial-text-muted">Date Final</label>
                        <InputText
                          type="date"
                          value={formData.data_mov}
                          onChange={(e) => setFormData({ ...formData, data_mov: e.target.value })}
                          className="w-full font-bold"
                        />
                      </div>
                    </div>

                    {/* Textarea ocupando a largura total abaixo do grid */}
                    <div className="w-full">
                      <label className="label-caps block mb-1 text-industrial-text-muted">New Technical Status / Comments</label>
                      <InputTextarea
                        value={formData.comments || ''} // 🌟 CORREÇÃO: Garante que se for null, vira uma string vazia
                        onChange={(e) => setFormData(prev => ({ ...prev, comments: e.target.value }))}
                        placeholder="Insert the new analyses..."
                        className="w-full font-bold h-8 resize-none overflow-y-auto"
                      />
                    </div>

                    {/* Footer Step 3 - Extremos com botão Save ultra-compacto */}
                      <div className="w-full flex justify-between items-center pt-1.5 border-t border-industrial-outline/20 mt-2">
                        <Button
                          type="button"
                          onClick={() => stepperRef.current.prevCallback()}
                          className="w-20 flex-shrink-0"
                        >
                          Back
                        </Button>
                      </div>

                  </div>
                </StepperPanel>

              </Stepper>
            </div>


          </div>  


          {/* Direita: Visualização de Fotos */}
          <div className="md:col-span-5 space-y-6">
            {renderPhotoViewSection("Photo - Before", formData.foto_antes)}
            {renderPhotoViewSection("Photo - After", formData.foto_depois)}
          </div>


        </div>

    </Dialog>
  );
}
