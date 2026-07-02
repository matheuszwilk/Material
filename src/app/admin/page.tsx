"use client";

import { useState } from "react";
import { SyncButton } from "./components/SyncButton";
import { UserTable } from "@/src/components/UserTable"; // 💡 Importa a tabela
import { UserPlus, ShieldAlert, CheckCircle2, Terminal, Server } from "lucide-react";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";

const roleOptions = [
  { label: "Operator (Acesso Leitura)", value: "user" },
  { label: "Supervisor (Escrita Parcial)", value: "supervisor" },
  { label: "Gerente (Escrita Parcial)", value: "manager" },
  { label: "Administrador (Acesso Total)", value: "admin" },
];

export default function AdminPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // 💡 Gatilho para avisar a tabela que um usuário foi criado e ela deve se atualizar
  const [refreshTable, setRefreshTable] = useState(false);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Falha ao processar cadastro.");
      }

      setSuccess(data.message);
      setName("");
      setEmail("");
      setPassword("");
      setRole("user");
      
      // 🔄 Inverte o booleano para disparar o useEffect dentro da tabela
      setRefreshTable(prev => !prev);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-industrial-text select-none">
      
      <div className="page-header">
        <div className="space-y-1">
          <p className="eyebrow">Infraestrutura</p>
          <h1 className="page-title">
            ADMIN PANEL
          </h1>
          <p className="page-subtitle">
            Gerenciamento de infraestrutura, controle de acessos, cargas pesadas de dados e manutenção de tabelas.
          </p>
        </div>
      </div>

      <div className="border-t border-industrial-outline" />

      {/* Grid de Ferramentas Administrativas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Bloco de Formulário de Cadastro (Esquerda e Centro) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="industrial-card space-y-5">
            <div className="flex items-center gap-2 border-b border-industrial-outline/30 pb-3">
              <UserPlus className="w-4 h-4 text-brand-primary" />
              <h3 className="section-title uppercase tracking-wider">
                Controle de Acessos & Perfis (Better Auth)
              </h3>
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-status-error/10 border border-status-error/30 p-2.5 rounded text-xs text-status-error font-medium">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 bg-status-success/10 border border-status-success/30 p-2.5 rounded text-xs text-status-success font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="label-caps block">Nome Completo</label>
                  <InputText
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: João Silva"
                    className="w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="label-caps block">E-mail Corporativo</label>
                  <InputText
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="joao.silva@empresa.com"
                    className="w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="label-caps block">Senha Inicial</label>
                  <InputText
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="label-caps block">Nível de Permissão (Role)</label>
                  <Dropdown
                    value={role}
                    onChange={(e) => setRole(e.value)}
                    options={roleOptions}
                    optionLabel="label"
                    className="w-full cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Gravando no Banco..." : "Registrar Usuário"}
                </Button>
              </div>
            </form>
          </div>

          {/* 💡 A TABELA VISUAL INJETADA CENTRALIZADAMENTE AQUI ABAIXO */}
          <UserTable refreshTrigger={refreshTable} />
        </div>

        {/* Coluna Direita (Sincronização BOM & Logs) */}
        <div className="space-y-6">
          <div className="industrial-card space-y-4">
            <div className="flex items-center gap-2 border-b border-industrial-outline/30 pb-2">
              <Server className="w-4 h-4 text-brand-primary" />
              <h3 className="section-title uppercase tracking-wider">
                Sincronização (BOM)
              </h3>
            </div>
            
            <p className="text-xs text-industrial-text-muted leading-relaxed">
              Inicia o streaming em lote de aproximadamente 2M de registros do MariaDB para o PostgreSQL. 
              Limpa tabelas e rotaciona os históricos diários na tabela <code className="text-brand-primary bg-brand-primary/5 px-1 py-0.5 rounded border border-brand-primary/10 font-mono">bom_ben_before</code>.
            </p>
            
            <div className="pt-2">
              <SyncButton />
            </div>
          </div>

          <div className="p-4 border border-industrial-outline/40 bg-industrial-surface/50 rounded-xl text-[11px] font-mono text-industrial-text-muted space-y-1">
            <div className="flex items-center gap-1.5 text-brand-primary font-bold mb-1.5">
              <Terminal className="w-4 h-4" />
              <span>LOG DE SEGURANÇA</span>
            </div>
            <p>[SEC]: Better Auth engine active on schema 'auth'.</p>
            <p>[DB]: Isolated connection pooling validated.</p>
            <p>[SYS]: Node runtime environment stable.</p>
          </div>
        </div>

      </div>
    </div>
  );
}
