'use client';

import { useState } from 'react';
import { handleRunSyncBom } from '@/src/app/bom/actions';
import { Button } from 'primereact/button';
import { RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';


export function SyncButton() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const handleSync = async () => {
    const confirmar = window.confirm(
      "AVISO DE INFRAESTRUTURA:\n\n" +
      "Você está prestes a processar uma carga em tempo real de 2 milhões de registros.\n" +
      "Deseja iniciar o pipeline de streaming agora?"
    );

    if (!confirmar) return;

    setStatus('loading');
    setFeedbackMessage('Conectando streams... Efetuando TRUNCATE e rotacionando dados históricos...');

    try {
      const result = await handleRunSyncBom();

      if (result.success) {
        setStatus('success');
        setFeedbackMessage(result.message);
      } else {
        setStatus('error');
        setFeedbackMessage(result.message);
      }
    } catch (error) {
      setStatus('error');
      setFeedbackMessage('Falha crítica de comunicação ou estouro de timeout no Gateway do Banco de Dados.');
    }
  };

  return (
    <div className="space-y-4">
      <Button
        type="button"
        severity="secondary"
        onClick={handleSync}
        disabled={status === 'loading'}
        className={`w-full
          ${status === 'loading'
            ? 'border-brand-primary text-brand-primary animate-pulse'
            : ''
          }`}
      >
        <RefreshCw className={`w-4 h-4 ${status === 'loading' ? 'animate-spin text-brand-primary' : 'text-industrial-text-muted'}`} />
        {status === 'loading' ? 'Processando Pipe Streaming...' : 'Iniciar Sincronização Diária'}
      </Button>

      {/* Box de Notificação do Sistema */}
      {status !== 'idle' && (
        <div className={`p-4 rounded-xl text-xs flex gap-3 items-start border font-medium leading-relaxed
          ${status === 'loading' ? 'bg-industrial-surface-high/50 border-industrial-outline text-industrial-text-muted' : ''}
          ${status === 'success' ? 'bg-status-success/10 border-status-success/30 text-status-success' : ''}
          ${status === 'error' ? 'bg-status-error/10 border-status-error/30 text-status-error' : ''}
        `}>
          {status === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 text-status-success mt-0.5" />}
          {status === 'error' && <AlertTriangle className="w-4 h-4 shrink-0 text-status-error mt-0.5" />}
          {status === 'loading' && <RefreshCw className="w-4 h-4 shrink-0 text-brand-primary animate-spin mt-0.5" />}
          
          <span className="flex-1">{feedbackMessage}</span>
        </div>
      )}
    </div>
  );
}

/*
async function NAO_USAR_syncPriceStart() {
  try {
   
    // Query otimizada filtrando especificamente o input do usuário
    const sql = `
      INSERT INTO mps_price_start (
        organizacao, item, currency_local, start_date, price_unit
      )
    SELECT DISTINCT ON (p.organizacao, p.item)
    p.organizacao,
    p.item,
    p.currency_local,
    p.start_date,
    p.price_unit
    FROM mps_price p
    WHERE p.organizacao NOT IN ('Org Code')

    -- O ORDER BY dita a regra: primeiro agrupa, depois ordena para pegar o topo
    ORDER BY p.organizacao, p.item, p.start_date DESC;

    
    LEFT JOIN mps_price_start dest 
    ON p.organizacao=dest.organizacao 
    AND p.item = dest.item
     
    WHERE dest.organizacao IS NULL
    `;

   
    // Executa a inserção diretamente no banco
    const result = await pool.query(sql);
    
    return { 
      success: true, 
      insertedCount: result.rowCount // Retorna 1 se inseriu, ou 0 se já existia
    };

  } catch (error) {
    console.error('Erro na sincronização individual de MPS_PRICE_START:', error);
    return { success: false, error: 'Falha ao processar e salvar os registros da MPS_PRICE_START.' };
  }
}
  */