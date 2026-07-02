"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation'; 
import {
  ShieldCheck, LayoutDashboard, FileCheck, BarChart3, Settings,
  User, Eye, Layers, ChevronLeft, ChevronRight, Coins, Briefcase, LogOut
} from 'lucide-react';
import { cn } from '../lib/utils';
import { IMAGES } from '../constants';
import { authClient } from '../lib/auth-client'; // 🔐 Importa o cliente do Better Auth
import { SIDEBAR_ROUTES } from '../constants/routes'; // 🔄 Importa a Fonte Única de Verdade com os ícones reais



const navItems = SIDEBAR_ROUTES;

// 🔄 1. Movido para fora e exportado com o campo 'roles' para servir como Fonte Única de Verdade para o Middleware
/*export const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'user'] },
  { to: '/patrol', label: 'Patrol', icon: FileCheck, roles: ['admin', 'manager', 'user'] },
  { to: '/viability', label: 'Viability', icon: ShieldCheck, roles: ['admin', 'manager', 'supervisor'] },
  { to: '/listagem_geral', label: 'List View', icon: Layers, roles: ['admin', 'manager', 'user'] },
  { to: '/resume', label: 'Resume', icon: Eye, roles: ['admin', 'manager', 'user'] },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['admin', 'manager'] }, // Restrito a Admin e Manager
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['admin', 'manager', 'user'] },
  { to: '/admin', label: 'Admin Panel', icon: User, roles: ['admin'] }, // Exclusivo Admin
  { to: '/admin/upload', label: 'Data Import (ETL)', icon: Coins, roles: ['admin'] }, // Exclusivo Admin
];
*/
export default function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // 🔐 2. Captura os dados de sessão do usuário atual em tempo real
  const { data: session } = authClient.useSession();
  const userRole = session?.user?.role || "user"; // Fallback caso não encontre

  // 🔒 3. Filtra as rotas exibidas: o usuário só enxergará o que ele tiver permissão de acessar
  
  const allowedNavItems = navItems.filter(item => item.roles.includes(userRole));


  return (
    <aside
      className={cn(
        "border-r border-industrial-outline bg-industrial-surface flex flex-col h-screen select-none",
        // 📱 Mobile: gaveta off-canvas controlada pelo hambúrguer do Header
        "fixed inset-y-0 left-0 z-50 w-64 shadow-2xl transition-transform duration-300 ease-in-out",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
        // 🖥️ Desktop: estática e recolhível
        "lg:static lg:translate-x-0 lg:shadow-none lg:transition-[width]",
        isCollapsed ? "lg:w-16" : "lg:w-64"
      )}
    >
      {/* Botão Flutuante Gatilho (somente desktop) */}
      <button
        type="button"
        aria-label={isCollapsed ? "Expandir menu" : "Recolher menu"}
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="hidden lg:block absolute top-6 -right-3 bg-industrial-surface border border-industrial-outline p-1 rounded-full text-industrial-text-muted hover:text-industrial-text hover:bg-industrial-surface-highest transition-colors z-50 shadow-md"
      >
        {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Header do Menu */}
      <div className={cn("p-6 mb-4 border-b border-industrial-outline/20", isCollapsed && "px-4 text-center")}>
        {isCollapsed ? (
          <h1 className="text-lg font-black text-brand-primary">M</h1>
        ) : (
          <>
            <h1 className="text-lg font-black tracking-tighter text-industrial-text">MPS</h1>
            <p className="text-[11px] text-industrial-text-muted font-bold tracking-[0.2em] truncate">Material Packaging System</p>
          </>
        )}
      </div>

      {/* Navegação Principal Dinâmica e Protegida */}
      <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden">
        {allowedNavItems.map((item) => {
          const isActive = pathname === item.to || pathname.startsWith(item.to + '/');
          return (
            <Link
              key={item.to}
              href={item.to}
              onClick={onClose}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "flex items-center py-3 transition-all duration-200 group border-r-2",
                isCollapsed ? "justify-center px-0" : "px-6",
                isActive
                  ? "text-brand-primary border-brand-primary bg-brand-primary/5"
                  : "text-industrial-text-muted border-transparent hover:text-industrial-text hover:bg-industrial-surface-high"
              )}
            >
              <item.icon className={cn("w-5 h-5 shrink-0", !isCollapsed && "mr-3")} />
              {!isCollapsed && <span className="font-medium text-sm animate-in fade-in duration-300">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

           {/* Rodapé com Usuário e Botão de Logout */}
      <div className={cn("p-6 border-t border-industrial-outline bg-industrial-surface-high/20 mt-auto", isCollapsed && "p-3 flex flex-col items-center justify-center")}>
        <div className="flex items-center justify-between w-full gap-2 min-w-0">
          
          {/* Informações do Perfil */}
          <div className="flex items-center space-x-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg bg-industrial-surface-highest overflow-hidden border border-industrial-outline p-0.5 shrink-0">
              <img
                src={session?.user?.image || IMAGES.EXECUTIVE_USER}
                alt={session?.user?.name || "Executive User"}
                className="w-full h-full object-cover rounded"
              />
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0 animate-in fade-in duration-300">
                <p className="text-xs font-bold truncate text-industrial-text">{session?.user?.name || "Administrador"}</p>
                <p className="text-[10px] text-industrial-text-muted truncate uppercase tracking-tight font-semibold flex items-center gap-1">
                  {userRole === "admin" ? (
                    <><Settings className="w-3 h-3 shrink-0" /> Administrator</>
                  ) : userRole === "manager" ? (
                    <><Briefcase className="w-3 h-3 shrink-0" /> Manager</>
                  ) : userRole === "supervisor" ? (
                    <><Eye className="w-3 h-3 shrink-0" /> Supervisor</>
                  ) : (
                    <><User className="w-3 h-3 shrink-0" /> Operator</>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* 🚪 Botão de Desconexão (Exibido apenas quando a Sidebar está Aberta) */}
          {!isCollapsed && (
            <button
              type="button"
              onClick={async () => {
                await authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => {
                      window.location.href = "/login";
                    },
                  },
                });
              }}
              title="Sair do Sistema"
              aria-label="Sair do Sistema"
              className="p-2 text-industrial-text-muted hover:text-status-error hover:bg-status-error/10 rounded-lg border border-industrial-outline/30 hover:border-status-error/30 transition-all shrink-0 cursor-pointer flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 🚪 Botão de Desconexão Isolado (Exibido apenas quando a Sidebar está Recolhida / Encolhida) */}
        {isCollapsed && (
          <button
            type="button"
            onClick={async () => {
              await authClient.signOut({
                fetchOptions: {
                  onSuccess: () => {
                    window.location.href = "/login";
                  },
                },
              });
            }}
            title="Sair do Sistema"
            aria-label="Sair do Sistema"
            className="w-10 h-10 mt-2 flex items-center justify-center text-industrial-text-muted hover:text-status-error hover:bg-status-error/10 rounded-lg border border-industrial-outline hover:border-status-error/20 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
}
