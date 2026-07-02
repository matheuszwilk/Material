"use client";

import { usePathname } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import  navItems  from "./Sidebar";

// MAPEAMENTO CORPORATIVO CENTRALIZADO DE ESCRITA
// Define quais perfis têm direito de alteração/edição em cada rota
const WRITE_PERMISSIONS: Record<string, string[]> = {
  "/viability": ["admin", "manager","supervisor"], // Apenas Admin, Manager e Supervisor editam
  "/patrol": ["admin", "manager"],
  "/settings": ["admin"],              // Apenas Admin altera configurações
};

export default function RoleGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-industrial-surface text-industrial-text-muted">
        <p className="text-sm font-semibold animate-pulse">Autenticando canal corporativo...</p>
      </div>
    );
  }

  const userRole = session?.user?.role || "user";

  // 1. Encontra se a página atual possui restrição de escrita mapeada
  const matchedRoute = Object.keys(WRITE_PERMISSIONS).find((route) =>
    pathname === route || pathname.startsWith(route + "/")
  );

  // 2. Se a rota não está mapeada no controle de escrita, ela permite edição livre por qualquer um
  if (!matchedRoute) {
    return <>{children}</>;
  }

  // 3. Verifica se o perfil do usuário logado está na lista permitida para editar
  const canEdit = WRITE_PERMISSIONS[matchedRoute].includes(userRole);

  // 4. Se o usuário tem permissão de escrita, renderiza a página limpa e normal
  if (canEdit) {
    return <>{children}</>;
  }

  // 5. MÁGICA ARQUITETURAL: Se ele tem apenas permissão de LEITURA, envolvemos a página 
  // em um fieldset desabilitado + um aviso visual discreto. Isso congela todos os botões e inputs das suas telas antigas!
  return (
    <div className="relative w-full h-full">
      {/* Alerta corporativo no topo informando o modo de leitura */}
      <div className="bg-status-warning/10 border-b border-status-warning/30 px-6 py-2 text-xs text-status-warning font-medium flex items-center gap-2 select-none animate-in slide-in-from-top duration-300">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>Mode: Read-Only (Seu perfil permite apenas a visualização de dados nesta tela)</span>
      </div>
      
      <fieldset disabled className="w-full h-full pointer-events-none opacity-90 [&_button]:hidden">
        <div className="pointer-events-auto">
          {children}
        </div>
      </fieldset>
    </div>
  );
}
