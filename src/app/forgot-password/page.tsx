"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, ShieldCheck, ShieldAlert } from "lucide-react";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { authClient } from "@/src/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(false);
    setError(null);
    setSuccess(false);

    // 🔒 Dispara o fluxo do Better Auth para gerar o token e chamar o backend
    const { error: resetError } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password", // Rota para onde o link enviado vai apontar
    });

    if (resetError) {
      setError(resetError.message || "Erro ao processar solicitação.");
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-industrial-surface-lowest text-industrial-text p-6 select-none font-sans">
      <div className="auth-card w-full max-w-md p-8">
        <div className="absolute top-0 left-0 right-0 h-1 bg-brand-primary" />

        <div className="mb-6">
          <h1 className="text-xl font-black tracking-tight uppercase">Recuperar Senha</h1>
          <p className="text-xs text-industrial-text-muted mt-1">Insira seu e-mail para receber as instruções de redefinição.</p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 bg-status-error/10 border border-status-error/30 p-3 rounded-lg text-xs text-status-error font-medium">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="flex items-center gap-2 bg-status-success/10 border border-status-success/30 p-3 rounded-lg text-xs text-status-success font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Instruções enviadas! Verifique os logs do terminal corporativo ou seu e-mail.</span>
            </div>
            <Link href="/login" className="btn btn-secondary w-full">
              <ArrowLeft className="w-4 h-4" /> Voltar para o Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-industrial-text-muted uppercase tracking-wider block">E-mail Corporativo</label>
              <div className="relative flex items-center">
                <Mail className="absolute left-3 w-4 h-4 text-industrial-text-muted z-10" />
                <InputText
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@empresa.com"
                  className="w-full pl-10"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="text-brand-on-primary w-full justify-center">
              {loading ? "Processando..." : "Solicitar Redefinição"}
            </Button>

            <Link href="/login" className="flex items-center justify-center gap-1 text-xs text-industrial-text-muted hover:text-industrial-text pt-2 transition-colors">
              <ArrowLeft className="w-4 h-4" /> Cancelar e voltar
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
