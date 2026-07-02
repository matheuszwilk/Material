"use client";

import { useState, Suspense } from "react"; // 💡 Adicionado Suspense
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ShieldAlert, CheckCircle2, Loader2 } from "lucide-react";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { authClient } from "@/src/lib/auth-client";

// 1. Movemos a lógica do formulário para este subcomponente interno
function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // 🔑 Captura de forma segura o token anexado na URL pelo Better Auth
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password !== confirmPassword) {
      setError("As senhas informadas não coincidem.");
      setLoading(false);
      return;
    }

    if (!token) {
      setError("Token de redefinição ausente ou expirado.");
      setLoading(false);
      return;
    }

    // 🔒 Envia a nova senha informada ao banco via Better Auth
    const { error: resetError } = await authClient.resetPassword({
      newPassword: password,
      token: token,
    });

    if (resetError) {
      setError(resetError.message || "Falha ao atualizar senha corporativa.");
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);

    // Redireciona o operador de volta após 3 segundos
    setTimeout(() => {
      router.push("/login");
    }, 3000);
  }

  return (
    <form onSubmit={handleResetPassword} className="space-y-4">
      {error && (
        <div className="mb-4 flex items-center gap-2 bg-status-error/10 border border-status-error/30 p-3 rounded-lg text-xs text-status-error font-medium">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success ? (
        <div className="flex items-center gap-2 bg-status-success/10 border border-status-success/30 p-3 rounded-lg text-xs text-status-success font-medium animate-in fade-in duration-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Senha atualizada com sucesso! Redirecionando para o painel de login...</span>
        </div>
      ) : (
        <>
          {/* Nova Senha */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-industrial-text-muted uppercase tracking-wider block">Nova Senha</label>
            <div className="relative flex items-center">
              <Lock className="absolute left-3 w-4 h-4 text-industrial-text-muted z-10" />
              <InputText
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10"
              />
            </div>
          </div>

          {/* Confirmar Senha */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-industrial-text-muted uppercase tracking-wider block">Confirmar Nova Senha</label>
            <div className="relative flex items-center">
              <Lock className="absolute left-3 w-4 h-4 text-industrial-text-muted z-10" />
              <InputText
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading || !token}
            className="text-brand-on-primary w-full justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? "Salvando Alteração..." : "Redefinir Senha"}</span>
          </Button>
        </>
      )}
    </form>
  );
}

// 2. O Export principal envelopa o formulário garantindo compatibilidade com o Next.js Build
export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-industrial-surface-lowest text-industrial-text p-6 select-none font-sans">
      <div className="auth-card w-full max-w-md p-8">
        <div className="absolute top-0 left-0 right-0 h-1 bg-brand-primary" />

        <div className="mb-6">
          <h1 className="text-xl font-black tracking-tight uppercase">Nova Senha</h1>
          <p className="text-xs text-industrial-text-muted mt-1">Defina seus novos parâmetros de acesso ao sistema.</p>
        </div>

        {/* 🔒 Protege a leitura dos parâmetros de URL contra travamentos de build */}
        <Suspense fallback={
          <div className="flex flex-col items-center justify-center py-6 text-industrial-text-muted gap-2 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-brand-primary" />
            <span>Carregando chaves de segurança...</span>
          </div>
        }>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
