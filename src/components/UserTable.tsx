"use client";

import { useEffect, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Dropdown, DropdownChangeEvent } from "primereact/dropdown"; // 💡 Adicionado dropdown do PrimeReact
import { Button } from "primereact/button";
import { Users, RefreshCw } from "lucide-react";

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  isOnline: boolean;
}

export function UserTable({ refreshTrigger }: { refreshTrigger: boolean }) {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Lista de perfis disponíveis mapeados para as opções do Dropdown
  const roleOptions = [
  { label: "Admin", value: "admin" },
  { label: "Manager", value: "manager" },
  { label: "Supervisor", value: "supervisor" }, // 💡 Adicionado aqui
  { label: "User", value: "user" }
];

  async function fetchUsers() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/list-users");
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      }
    } catch (err) {
      console.error("Erro ao carregar usuários:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, [refreshTrigger]);

  // 🔒 Dispara a alteração do perfil direto no PostgreSQL via API
  async function handleRoleChange(userId: string, newRole: string) {
    setUpdatingId(userId);
    try {
      const response = await fetch("/api/admin/update-role", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, newRole }),
      });

      if (response.ok) {
        // Atualiza o estado visual local sem precisar dar um refetch completo
        setUsers((prevUsers) =>
          prevUsers.map((user) =>
            user.id === userId ? { ...user, role: newRole } : user
          )
        );
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Erro ao atualizar permissão.");
      }
    } catch (err) {
      console.error("Falha na alteração de perfil:", err);
    } finally {
      setUpdatingId(null);
    }
  }

  const nameBodyTemplate = (rowData: UserItem) => {
    return (
      <div className="flex items-center gap-2">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            rowData.isOnline
              ? "bg-status-success shadow-[0_0_8px_rgba(74,222,128,0.5)] animate-pulse"
              : "bg-industrial-outline"
          }`}
          title={rowData.isOnline ? "Online" : "Desconectado"}
        />
        <span className="font-medium text-industrial-text">{rowData.name}</span>
      </div>
    );
  };

  // 🎨 Template da Ação de Alterar Perfil (Injeta o seletor do PrimeReact)
  const actionBodyTemplate = (rowData: UserItem) => {
    const isCurrentUpdating = updatingId === rowData.id;

    return (
      <div className="flex justify-end p-fluid">
        <Dropdown
          value={rowData.role}
          options={roleOptions}
          optionLabel="label"
          onChange={(e: DropdownChangeEvent) => handleRoleChange(rowData.id, e.value)}
          disabled={isCurrentUpdating}
          placeholder="Selecione o Perfil"
          className="w-32 text-xs p-inputtext-sm text-left border border-industrial-outline bg-industrial-surface-highest focus:outline-none"
          panelClassName="bg-industrial-surface-highest border border-industrial-outline text-xs text-industrial-text font-sans"
        />
      </div>
    );
  };

  return (
    <div className="industrial-card space-y-4 font-sans">

      <div className="flex items-center justify-between border-b border-industrial-outline/30 pb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-brand-primary" />
          <h3 className="section-title uppercase tracking-wider">
            Colaboradores Cadastrados
          </h3>
        </div>
        <Button
          type="button"
          text
          onClick={fetchUsers}
          aria-label="Atualizar Lista"
          className="p-1 text-industrial-text-muted hover:text-industrial-text"
          title="Atualizar Lista"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <div className="p-datatable-sm text-xs">
        <DataTable 
          value={users} 
          loading={loading}
          scrollHeight="280px" 
          scrollable
          emptyMessage="Nenhum colaborador ativo mapeado no sistema."
          className="border border-industrial-outline/10 rounded-xl overflow-hidden text-xs"
          rowClassName={() => "hover:bg-industrial-surface-highest/10 transition-colors duration-150"}
        >
          <Column 
            field="name" 
            header="Nome" 
            body={nameBodyTemplate} 
            headerClassName="text-[10px] uppercase font-bold text-industrial-text-muted tracking-wider py-3 px-4 bg-industrial-surface border-b border-industrial-outline/20"
            className="py-2.5 px-4"
          />
          <Column 
            field="email" 
            header="E-mail Corporativo" 
            headerClassName="text-[10px] uppercase font-bold text-industrial-text-muted tracking-wider py-3 px-4 bg-industrial-surface border-b border-industrial-outline/20"
            className="py-2.5 px-4 text-industrial-text-muted"
          />
          {/* 💡 Nova Coluna com o seletor Dropdown do PrimeReact */}
          <Column 
            header="Modificar Escopo" 
            body={actionBodyTemplate}
            align="right"
            headerClassName="text-[10px] text-right uppercase font-bold text-industrial-text-muted tracking-wider py-3 px-4 bg-industrial-surface border-b border-industrial-outline/20"
            className="py-1.5 px-4"
          />
        </DataTable>
      </div>
    </div>
  );
}
