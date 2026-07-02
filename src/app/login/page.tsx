"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link"; // 💡 Importação adicionada para navegação das páginas limpas
import { ShieldAlert, LogIn, Lock, Mail, Eye, EyeOff } from "lucide-react";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { authClient } from "@/src/lib/auth-client";
import { cn } from "@/src/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Captura para onde o usuário ia antes de ser interceptado (padrão: /dashboard)
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  // Estados do formulário
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Conexão com o motor do Better Auth utilizando as credenciais informadas
    const { error: signInError } = await authClient.signIn.email({
      email,
      password,
      callbackURL: callbackUrl,
    });

    if (signInError) {
      setLoading(false);
      // Tratamento de mensagens corporativas amigáveis para falhas de login
      if (signInError.status === 401 || signInError.status === 400) {
        setError("Credenciais inválidas. Verifique seu e-mail e senha corporativos.");
      } else {
        setError(signInError.message || "Erro de conexão com o servidor de autenticação.");
      }
      return;
    }

    // Se o login for bem-sucedido, redireciona o usuário para o painel
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-industrial-surface-lowest text-industrial-text p-6 select-none font-sans">
      <div className="auth-card w-full max-w-md p-8">

        {/* Detalhe de Linha Industrial de Marca no Topo */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-brand-primary" />

        {/* Cabeçalho da Tela */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-black tracking-tighter text-industrial-text mb-1">MPS</h1>
          <p className="text-xs text-industrial-text-muted font-bold tracking-[0.25em] uppercase">
            Material Packaging System
          </p>
        </div>

        {/* Alerta de Erro de Autenticação */}
        {error && (
          <div className="mb-6 flex items-start gap-3 bg-status-error/10 border border-status-error/30 p-3 rounded-lg text-xs text-status-error font-medium animate-in fade-in slide-in-from-top duration-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Formulário de Login */}
        <form onSubmit={handleLogin} className="space-y-5">
          
          {/* Campo de Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-industrial-text-muted uppercase tracking-wider block">
              E-mail
            </label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3 w-4 h-4 text-industrial-text-muted z-10" />
              <InputText
                type="email"
                required
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@empresa.com"
                className="w-full pl-10"
              />
            </div>
          </div>

          {/* Campo de Senha */}
          <div className="space-y-1.5">
            {/* 💡 Ajustado para alinhar a label à esquerda e o link de redefinição à direita */}
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-industrial-text-muted uppercase tracking-wider block">
                Password
              </label>
              
              {/* 💡 Link de redefinição adicionado mantendo a harmonia com o tema dark */}
              <Link 
                href="/forgot-password" 
                className="text-[11px] text-brand-primary hover:underline hover:text-brand-primary/80 transition-colors tracking-wide font-medium"
              >
                Forgot password??
              </Link>
            </div>
            
            <div className="relative flex items-center">
              <Lock className="absolute left-3 w-4 h-4 text-industrial-text-muted z-10" />
              <InputText
                type={showPassword ? "text" : "password"}
                required
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 z-10 text-industrial-text-muted hover:text-industrial-text transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Botão de Submissão */}
          <Button
            type="submit"
            disabled={loading}
            className={cn(
              "text-brand-on-primary w-full mt-2 justify-center gap-2",
              loading && "animate-pulse"
            )}
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? "VALIDANDO ACESSO..." : "ACESSAR SISTEMA"}</span>
          </Button>
        </form>

        {/* Rodapé de Informação de TI */}
        <div className="mt-8 pt-4 border-t border-industrial-outline/20 text-center">
          <p className="text-[10px] text-industrial-text-muted/60">
            Restricted access for authorized personnel. <br />
            Technical support: geyse.silvati@lge.com
          </p>
        </div>

      </div>
    </div>
  );
}
