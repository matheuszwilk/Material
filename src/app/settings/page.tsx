"use client";

import { useState } from "react";
import Link from "next/link";
import {
  User, Mail, ShieldCheck, Bell, Rows3, Sparkles, KeyRound, LogOut, Terminal,
} from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { IMAGES } from "@/src/constants";
import { InputSwitch } from "primereact/inputswitch";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";

const roleLabel: Record<string, string> = {
  admin: "Administrator",
  manager: "Manager",
  supervisor: "Supervisor",
  user: "Operator",
};

function Toggle({
  enabled, onChange, label, description, icon: Icon,
}: {
  enabled: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-industrial-outline/30 last:border-0">
      <div className="flex items-start gap-3 min-w-0">
        <span className="mt-0.5 text-industrial-text-muted shrink-0"><Icon className="w-4 h-4" /></span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-industrial-text">{label}</p>
          <p className="text-xs text-industrial-text-muted">{description}</p>
        </div>
      </div>
      <InputSwitch
        checked={enabled}
        onChange={(e) => onChange(e.value)}
        aria-label={label}
        className="shrink-0"
      />
    </div>
  );
}

export default function SettingsPage() {
  const { data: session } = authClient.useSession();
  const role = session?.user?.role || "user";

  const [compactTables, setCompactTables] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [rowsPerPage, setRowsPerPage] = useState("5");

  const rowsPerPageOptions = ["5", "10", "20", "50"].map((n) => ({ label: n, value: n }));

  async function signOut() {
    await authClient.signOut({
      fetchOptions: { onSuccess: () => { window.location.href = "/login"; } },
    });
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="page-header">
        <div className="space-y-1">
          <p className="eyebrow">Workspace</p>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your profile, workspace preferences and session.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Profile */}
        <section className="industrial-card lg:col-span-1 space-y-5">
          <h2 className="section-title">Profile</h2>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-industrial-outline bg-industrial-surface-highest shrink-0">
              <img
                src={session?.user?.image || IMAGES.EXECUTIVE_USER}
                alt={session?.user?.name || "User"}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-base font-semibold text-industrial-text truncate">
                {session?.user?.name || "—"}
              </p>
              <span className="badge badge-info mt-1.5">
                <ShieldCheck className="w-3 h-3" /> {roleLabel[role] ?? role}
              </span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="label-caps flex items-center gap-1.5"><User className="w-3 h-3" /> Name</label>
              <InputText className="w-full" value={session?.user?.name || ""} readOnly />
            </div>
            <div className="space-y-1.5">
              <label className="label-caps flex items-center gap-1.5"><Mail className="w-3 h-3" /> Email</label>
              <InputText className="w-full" value={session?.user?.email || ""} readOnly />
            </div>
          </div>
        </section>

        {/* Preferences + security */}
        <div className="lg:col-span-2 space-y-6">
          <section className="industrial-card">
            <h2 className="section-title mb-1">Preferences</h2>
            <p className="page-subtitle mb-2">Workspace display options for this browser.</p>
            <Toggle icon={Rows3} label="Compact tables" description="Tighter row spacing in data grids." enabled={compactTables} onChange={setCompactTables} />
            <Toggle icon={Sparkles} label="Reduce motion" description="Minimize transitions and animations." enabled={reduceMotion} onChange={setReduceMotion} />
            <Toggle icon={Bell} label="Email alerts" description="Notify me when an audit changes status." enabled={emailAlerts} onChange={setEmailAlerts} />
            <div className="flex items-center justify-between gap-4 pt-3.5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-industrial-text-muted"><Rows3 className="w-4 h-4" /></span>
                <div>
                  <p className="text-sm font-medium text-industrial-text">Default rows per page</p>
                  <p className="text-xs text-industrial-text-muted">Initial page size for tables.</p>
                </div>
              </div>
              <Dropdown
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(e.value)}
                options={rowsPerPageOptions}
                optionLabel="label"
                className="!w-24 cursor-pointer shrink-0"
              />
            </div>
          </section>

          <section className="industrial-card">
            <h2 className="section-title mb-4">Security</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/forgot-password" className="w-full sm:w-auto">
                <Button type="button" severity="secondary" className="w-full sm:w-auto">
                  <KeyRound className="w-4 h-4" /> Reset password
                </Button>
              </Link>
              <Button type="button" severity="danger" onClick={signOut} className="w-full sm:w-auto">
                <LogOut className="w-4 h-4" /> Sign out
              </Button>
            </div>
          </section>

          <section className="industrial-card">
            <h2 className="section-title mb-3">System</h2>
            <div className="rounded-lg border border-industrial-outline/50 bg-industrial-surface-lowest/40 p-4 font-mono text-[11px] text-industrial-text-muted space-y-1.5">
              <div className="flex items-center gap-2 text-brand-primary/80"><Terminal className="w-3.5 h-3.5" /> MPS · Material Packaging System</div>
              <p>[BUILD]: v1.0.0 · production</p>
              <p>[SESSION]: {session?.user?.email || "anonymous"}</p>
              <p>[SUPPORT]: geyse.silvati@lge.com</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
