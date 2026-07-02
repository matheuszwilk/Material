"use client";

import Link from "next/link";
import { ShieldAlert, ArrowLeft, Terminal } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] bg-industrial-bg text-industrial-text p-6 select-none font-sans">
      <div className="auth-card w-full max-w-lg p-8">

        {/* Faixa de Alerta Crítico no Topo */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-status-error" />

        {/* Ícone e Título Principal */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 bg-status-error/10 border border-status-error/30 rounded-full flex items-center justify-center text-status-error mb-4 animate-pulse">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-black tracking-tight uppercase text-industrial-text">
            Acesso Restrito / Access Denied
          </h1>
          <p className="text-[11px] text-industrial-text-muted font-bold tracking-[0.2em] uppercase mt-1">
            Material Packaging System — Security
          </p>
        </div>

        {/* Bloco de Informação de Erro do Sistema */}
        <div className="bg-industrial-surface-highest border border-industrial-outline/50 p-4 rounded-xl text-sm text-industrial-text-muted space-y-3 mb-6">
          <p className="font-medium text-industrial-text">
           Your current user profile does not have the security privileges or authorization required to load the resources on this screen.
          </p>
          
          {/* Console Técnico de Auditoria Simulado */}
          <div className="pt-3 border-t border-industrial-outline/30 flex items-start gap-2 text-[11px] font-mono text-status-error/80">
            <Terminal className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p>[SYS_LOG]: HTTP_STATUS_403_FORBIDDEN</p>
              <p>[AUTH_MGR]: Role verification failed for current session token.</p>
              <p>[AUDIT]: Event logged with client IP address.</p>
            </div>
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/resume"
            className="btn btn-secondary w-full sm:flex-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return</span>
          </Link>

          <a
            href="mailto:geyse.silvati@lge.com"
            className="btn btn-danger w-full sm:w-auto"
          >
            Get Permission (TI)
          </a>
        </div>

        {/* Rodapé Corporativo Padrão */}
        <div className="mt-8 pt-4 border-t border-industrial-outline/20 text-center">
          <p className="text-[9px] text-industrial-text-muted/40 uppercase tracking-widest font-mono">
            MPS Security Module v1.0.0 // Protected Environment
          </p>
        </div>

      </div>
    </div>
  );
}
