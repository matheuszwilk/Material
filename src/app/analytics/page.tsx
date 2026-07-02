"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from "recharts";
import {
  TrendingUp, TrendingDown, Activity, Boxes, DollarSign, Gauge,
} from "lucide-react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { KPIS, PROJECTS, SAVINGS_HISTORY } from "@/src/constants";
import type { Project } from "@/src/types";
import { cn } from "@/src/lib/utils";

const CHART = {
  primary: "#8ed5ff",
  grid: "#3e484f",
  surface: "#171f33",
  text: "#dae2fd",
  muted: "#bdc8d1",
  success: "#4ade80",
  warning: "#ffb960",
  error: "#ffb4ab",
};

const fulfillmentBadge: Record<string, string> = {
  COMPLETED: "badge-success",
  PROCESSING: "badge-info",
  PENDING: "badge-warning",
  CANCELLED: "badge-error",
};

const tooltipStyle = {
  background: CHART.surface,
  border: `1px solid ${CHART.grid}`,
  borderRadius: "12px",
  color: CHART.text,
  fontSize: "12px",
  fontFamily: "var(--font-mono)",
  boxShadow: "var(--shadow-pop)",
} as const;

export default function AnalyticsPage() {
  const projectValues = useMemo(
    () =>
      PROJECTS.map((p) => ({
        name: p.itemId,
        value: Number(String(p.savings).replace(/[^0-9.-]/g, "")) || 0,
        fulfillment: p.fulfillment,
      })),
    []
  );

  const totalSavings = useMemo(
    () => projectValues.reduce((acc, p) => acc + p.value, 0),
    [projectValues]
  );

  const kpiIcons = [DollarSign, Activity, Gauge];

  const itemBody = (p: Project) => (
    <span className="data-mono text-brand-primary font-medium">{p.itemId}</span>
  );

  const descriptionBody = (p: Project) => (
    <span className="text-industrial-text-muted">{p.description}</span>
  );

  const phaseBody = (p: Project) => (
    <span className="text-xs uppercase tracking-wide text-industrial-text-muted">{p.phase}</span>
  );

  const statusBody = (p: Project) => (
    <span className={cn("badge", fulfillmentBadge[p.fulfillment] ?? "badge-neutral")}>
      <span className="badge-dot" /> {p.fulfillment}
    </span>
  );

  const savingsBody = (p: Project) => (
    <span className="data-mono text-status-success font-semibold">{p.savings}</span>
  );

  const progressBody = (p: Project) => (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 rounded-full bg-industrial-surface-highest overflow-hidden">
        <div className="h-full rounded-full bg-brand-primary" style={{ width: `${p.progress}%` }} />
      </div>
      <span className="data-mono text-[11px] text-industrial-text-muted w-8 text-right">{p.progress}%</span>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="page-header">
        <div className="space-y-1">
          <p className="eyebrow">Operational Intelligence</p>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            Consolidated savings, lifecycle and packing-efficiency trends across the program.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="badge badge-info">
            <span className="badge-dot" /> Live snapshot
          </span>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {KPIS.map((kpi, i) => {
          const Icon = kpiIcons[i % kpiIcons.length];
          const up = (kpi.trend ?? 0) >= 0;
          return (
            <div key={kpi.label} className="kpi-card">
              <div className="flex items-start justify-between">
                <p className="kpi-label">{kpi.label}</p>
                <Icon className="w-4 h-4 text-brand-primary/70 shrink-0" />
              </div>
              <p className="kpi-value mt-3">{kpi.value}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[11px] font-mono text-industrial-text-muted uppercase tracking-wide">
                  {kpi.subValue}
                </span>
                {typeof kpi.trend === "number" && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-bold",
                      up ? "text-status-success" : "text-status-error"
                    )}
                  >
                    {up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    {Math.abs(kpi.trend)}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Trend */}
        <div className="industrial-card xl:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Savings Efficiency Trend</h3>
            <span className="eyebrow">USD · 6 mo</span>
          </div>
          <div className="h-[280px] -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SAVINGS_HISTORY} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART.primary} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={CHART.primary} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART.grid} strokeOpacity={0.25} vertical={false} />
                <XAxis dataKey="name" stroke={CHART.muted} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={CHART.muted} fontSize={11} tickLine={false} axisLine={false} width={44} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: CHART.primary, strokeOpacity: 0.3 }} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={CHART.primary}
                  strokeWidth={2}
                  fill="url(#savingsFill)"
                  dot={{ r: 3, fill: CHART.primary, strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Savings by item */}
        <div className="industrial-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Savings by Item</h3>
            <span className="eyebrow">Top items</span>
          </div>
          <div className="h-[280px] -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectValues} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={CHART.grid} strokeOpacity={0.25} vertical={false} />
                <XAxis dataKey="name" stroke={CHART.muted} fontSize={10} tickLine={false} axisLine={false} interval={0} angle={-15} textAnchor="end" height={48} />
                <YAxis stroke={CHART.muted} fontSize={11} tickLine={false} axisLine={false} width={44} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: CHART.primary, fillOpacity: 0.06 }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {projectValues.map((p, i) => (
                    <Cell key={i} fill={p.value > 0 ? CHART.primary : CHART.grid} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Projects table */}
      <div className="industrial-card !p-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-industrial-outline bg-industrial-surface-high/30">
          <h3 className="section-title flex items-center gap-2">
            <Boxes className="w-4 h-4 text-brand-primary" /> Active Optimization Projects
          </h3>
          <span className="data-mono text-sm text-brand-primary font-semibold">
            ${totalSavings.toLocaleString("en-US")}
          </span>
        </div>
        <div className="overflow-x-auto">
          <DataTable value={PROJECTS} dataKey="id" paginator={false} className="w-full">
            <Column field="itemId" header="Item" body={itemBody} />
            <Column field="description" header="Description" body={descriptionBody} />
            <Column field="phase" header="Phase" body={phaseBody} />
            <Column field="fulfillment" header="Status" body={statusBody} />
            <Column field="savings" header="Savings" body={savingsBody} />
            <Column field="progress" header="Progress" body={progressBody} />
          </DataTable>
        </div>
      </div>
    </div>
  );
}
