'use client';

//import { createPatrulha } from '@/src/app/audits/actions';
import { createPatrulha } from '@/src/app/patrol/actions';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { useState, useTransition } from 'react';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';

interface FormErrors {
  organizacao?: string[];
  item?: string[];
  qty_antes?: string[];
  qty_depois?: string[];
  data_patrulha?: string[];
  status?: string[];
  comments?: string[];
}

export default function NewAuditDialog({ onClose, onSuccess }: { onClose: () => void, onSuccess?: () => void; }) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // Estados para forçar UPPERCASE visualmente em tempo real
  const [organizacao, setOrganizacao] = useState('');
  const [item, setItem] = useState('');
  const [status, setStatus] = useState('PENDING');

  const statusOptions = [
    { label: 'REQUESTED', value: 'REQUESTED' },
    { label: 'NOT POSSIBLE', value: 'NOT POSSIBLE' },
    { label: 'PENDING', value: 'PENDING' },
  ];

  // useTransition gerencia o estado assíncrono do servidor automaticamente
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setErrors({});
    setGlobalError(null);
    setSuccessMessage(null);

    // Garante que os valores vão em UPPERCASE mesmo se colados pelo mouse
    formData.set('organizacao', (formData.get('organizacao') as string || '').toUpperCase().trim());
    formData.set('item', (formData.get('item') as string || '').toUpperCase().trim());

    // Dispara a ação dentro da transição do React
    startTransition(async () => {
      const result = await createPatrulha(formData);

      if (result.success) {

        setSuccessMessage("Audit record saved successfully into database!");
         
        // 🌟 DISPARA A ATUALIZAÇÃO DA TELA ANTES DE FECHAR
        onSuccess?.();  
        
        // Aguarda 1.5 segundos exibindo a mensagem de sucesso antes de fechar o modal
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
         const errorData = result as any;
        if (errorData.details) {
          setErrors(errorData.details as FormErrors);
        } else {
          setGlobalError(result.error);
        }
      }
    });
  }

  const dialogHeader = (
    <h2 className="section-title uppercase tracking-wider">New Audit Entry</h2>
  );

  return (
    <Dialog
      visible={true}
      onHide={onClose}
      header={dialogHeader}
      modal
      dismissableMask
      className="w-[95vw] md:w-[32rem]"
      contentClassName="!p-6"
    >
      <div className="relative overflow-hidden">

        {/* BARRA DE PROGRESSO FLUIDA */}
        {isPending && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-industrial-outline overflow-hidden">
            <div className="h-full bg-brand-primary animate-pulse w-full duration-1000 origin-left" style={{ animationDuration: '1.5s' }} />
          </div>
        )}

        {/* MENSAGEM DE SUCESSO */}
        {successMessage && (
          <div className="mb-4 p-3 rounded-lg border border-status-success/30 bg-status-success/10 text-status-success text-xs font-bold uppercase flex items-center space-x-2 animate-in fade-in zoom-in-95 duration-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 animate-bounce" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* MENSAGEM DE ERRO GLOBAL */}
        {globalError && (
          <div className="mb-4 p-3 rounded-lg border border-status-error/30 bg-status-error/10 text-status-error text-xs font-bold uppercase text-center">
            {globalError}
          </div>
        )}

        <form action={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="label-caps block">Organization</label>
              <InputText
                name="organizacao"
                required
                disabled={isPending}
                value={organizacao}
                onChange={(e) => setOrganizacao(e.target.value.toUpperCase())}
                className="w-full"
              />
              {errors.organizacao && <p className="text-[10px] text-status-error mt-1 uppercase font-bold">{errors.organizacao}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="label-caps block">Item ID</label>
              <InputText
                name="item"
                required
                disabled={isPending}
                value={item}
                onChange={(e) => setItem(e.target.value.toUpperCase())}
                className="w-full"
              />
              {errors.item && <p className="text-[10px] text-status-error mt-1 uppercase font-bold">{errors.item}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="label-caps block">Qty Before</label>
              <InputText name="qty_antes" type="number" required disabled={isPending} className="w-full font-mono" />
              {errors.qty_antes && <p className="text-[10px] text-status-error mt-1 uppercase font-bold">{errors.qty_antes}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="label-caps block">Qty After</label>
              <InputText name="qty_depois" type="number" required disabled={isPending} className="w-full font-mono" />
              {errors.qty_depois && <p className="text-[10px] text-status-error mt-1 uppercase font-bold">{errors.qty_depois}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="label-caps block">Patrulha Date</label>
              <InputText
                name="data_patrulha"
                type="date"
                required
                disabled={isPending}
                defaultValue={new Date().toISOString().substring(0, 10)}
                className="w-full uppercase"
              />
              {errors.data_patrulha && <p className="text-[10px] text-status-error mt-1 uppercase font-bold">{errors.data_patrulha}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="label-caps block">Status</label>
              {/* Dropdown PrimeReact + input oculto para preservar o envio nativo do FormData */}
              <Dropdown
                value={status}
                onChange={(e) => setStatus(e.value)}
                options={statusOptions}
                optionLabel="label"
                disabled={isPending}
                className="w-full uppercase"
              />
              <input type="hidden" name="status" value={status} required />
              {errors.status && <p className="text-[10px] text-status-error mt-1 uppercase font-bold">{errors.status}</p>}
            </div>
          </div>

          {/* NOVO CAMPO: Comments ocupando a largura total (Full Width) */}
          <div className="w-full space-y-1.5">
            <label className="label-caps block">Comments / Remarks</label>
            <InputTextarea
              name="comments"
              disabled={isPending}
              rows={3}
              placeholder="Describe the situation or observations..."
              className="w-full resize-none"
            />
            {errors.comments && <p className="text-[10px] text-status-error mt-1 uppercase font-bold">{errors.comments}</p>}
          </div>

          {/* BOTÃO COM FEEDBACK */}
          <Button
            type="submit"
            disabled={isPending || !!successMessage}
            className="w-full"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : successMessage ? (
              <span>Saved!</span>
            ) : (
              <span>Save Audit Record</span>
            )}
          </Button>
        </form>
      </div>
    </Dialog>
  );
}
