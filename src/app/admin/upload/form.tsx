'use client';

import { useState, useRef } from 'react';
import { UploadCloud, RefreshCw, CheckCircle2, AlertTriangle, FileText, Database } from 'lucide-react';
import { Button } from 'primereact/button';

export function AdminUploadForm() {
  const [activeTab, setActiveTab] = useState<'price' | 'bom'>('price');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [fileName, setFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setFileName(file.name);
  };

  const handleProcessFile = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      alert("Por favor, selecione o arquivo correspondente primeiro.");
      return;
    }

    const labelCarga = activeTab === 'price' ? 'PREÇOS (mps_price)' : 'ESTRUTURA BOM (mps_explosion_package_supplier)';
    const confirmar = window.confirm(
      `CONFIRMAÇÃO DE PIPELINE DIÁRIO:\n\n` +
      `Você está prestes a injetar um volume massivo de linhas na tabela de ${labelCarga}.\n` +
      `Deseja iniciar a transmissão por streaming TCP?`
    );

    if (!confirmar) return;

    setStatus('loading');
    setMessage('Disparando bloco binário para os buffers do Postgres (Aguarde)...');

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const textContent = e.target?.result as string;
        
        // Define o endpoint correto de acordo com a aba
        const apiUrl = activeTab === 'price' ? '/api/upload-price' : '/api/upload-bom';

        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: textContent
        });

        const result = await response.json();

        if (result.success) {
          setStatus('success');
          setMessage(result.message);
          if (fileInputRef.current) fileInputRef.current.value = '';
          setFileName('');
        } else {
          setStatus('error');
          setMessage(result.message);
        }
      };
      
      reader.readAsText(file, 'latin1');
    } catch (err) {
      setStatus('error');
      setMessage('Erro crítico ao carregar arquivo no buffer do navegador.');
    }
  };

  const switchTab = (tab: 'price' | 'bom') => {
    setActiveTab(tab);
    setStatus('idle');
    setMessage('');
    setFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Cabeçalho do Hub */}
      <div className="page-header border-b border-industrial-outline pb-4">
        <div className="space-y-1.5">
          <span className="badge badge-error">
            Área Restrita / Central Ingestão ETL
          </span>
          <h1 className="page-title">
            Hub de Importação de Dados
          </h1>
          <p className="page-subtitle">
            Selecione o módulo correspondente para atualizar as tabelas do sistema.
          </p>
        </div>
      </div>

      {/* Abas de Navegação */}
      <div className="flex flex-wrap border-b border-industrial-outline gap-1">
        <Button
          type="button"
          text
          onClick={() => switchTab('price')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all rounded-none ${
            activeTab === 'price'
              ? 'border-brand-primary text-brand-primary bg-brand-primary/5'
              : 'border-transparent text-industrial-text-muted hover:text-industrial-text'
          }`}
        >
          <Database className="w-4 h-4" />
          Módulo Preços (MPS_PRICE)
        </Button>
        <Button
          type="button"
          text
          onClick={() => switchTab('bom')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all rounded-none ${
            activeTab === 'bom'
              ? 'border-brand-primary text-brand-primary bg-brand-primary/5'
              : 'border-transparent text-industrial-text-muted hover:text-industrial-text'
          }`}
        >
          <FileText className="w-4 h-4" />
          Módulo Estrutura (MPS_BOM)
        </Button>
      </div>

      {/* Dicas contextuais */}
      <p className="text-xs text-industrial-text-muted bg-industrial-surface-high/30 p-3 rounded-xl border border-industrial-outline/40">
        {activeTab === 'price'
          ? "Envie o arquivo contendo as colunas organizacao, item, currency_local, start_date e price_unit vigentes."
          : "Envie o arquivo de explosão contendo organizacao, modelo, item, parent, nivel, fqu e chaves p02/p03/p04."}
      </p>

      {/* Dropzone */}
      <div 
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-industrial-outline bg-industrial-surface-highest hover:bg-industrial-surface-high transition-all p-6 sm:p-12 text-center rounded-xl cursor-pointer space-y-3"
      >
        <UploadCloud className="w-10 h-10 mx-auto text-industrial-text-muted animate-pulse" />
        <div className="text-xs font-semibold text-industrial-text">
          {fileName ? `Selecionado: ${fileName}` : `Clique para selecionar o arquivo .txt deste módulo`}
        </div>
        <p className="text-[11px] text-industrial-text-muted">A injeção é realizada via Stream TCP síncrono</p>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept=".txt" 
          className="hidden" 
        />
      </div>

      {/* Botão Principal */}
      <Button
        type="button"
        onClick={handleProcessFile}
        disabled={status === 'loading'}
        className={`w-full flex items-center justify-center gap-2
          ${status === 'loading'
            ? 'bg-brand-primary/10 text-brand-primary border-brand-primary/30 cursor-not-allowed'
            : 'border-status-success/30 bg-status-success/10 text-status-success hover:bg-status-success/20'
          }`}
      >
        <RefreshCw className={`w-4 h-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
        {status === 'loading' ? 'Transmitindo dados em lote...' : `Iniciar Processamento de ${activeTab.toUpperCase()}`}
      </Button>

      {/* Mensagens de Feedback */}
      {status !== 'idle' && (
        <div className={`p-4 rounded-xl text-xs flex gap-3 items-start border font-medium leading-relaxed
          ${status === 'loading' ? 'bg-industrial-surface-high/50 border-industrial-outline text-industrial-text-muted' : ''}
          ${status === 'success' ? 'bg-status-success/10 border-status-success/30 text-status-success' : ''}
          ${status === 'error' ? 'bg-status-error/10 border-status-error/30 text-status-error' : ''}
        `}>
          {status === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 text-status-success mt-0.5" />}
          {status === 'error' && <AlertTriangle className="w-4 h-4 shrink-0 text-status-error mt-0.5" />}
          {status === 'loading' && <RefreshCw className="w-4 h-4 shrink-0 text-brand-primary animate-spin mt-0.5" />}
          
          <span className="flex-1">{message}</span>
        </div>
      )}
    </div>
  );
}
