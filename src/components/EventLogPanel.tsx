"use client";

import { useMemo, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  History,
  Info,
  Power,
  Trash2,
} from "lucide-react";
import { EventLogEntry, EventSeverity } from "@/lib/controller";

interface EventLogPanelProps {
  logs: EventLogEntry[];
  onClear: () => void;
}

type LogFilter = "ALL" | "PUMP" | "FAILSAFE" | "SYSTEM";

const severityConfig: Record<
  EventSeverity,
  {
    badge: string;
    icon: typeof Info;
  }
> = {
  info: {
    badge: "border-cyan-400/30 bg-cyan-500/10 text-cyan-300",
    icon: Info,
  },
  success: {
    badge: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
    icon: CheckCircle2,
  },
  warning: {
    badge: "border-amber-400/35 bg-amber-500/10 text-amber-300",
    icon: AlertOctagon,
  },
  danger: {
    badge: "border-rose-400/35 bg-rose-500/10 text-rose-300",
    icon: AlertOctagon,
  },
};

export function EventLogPanel({ logs, onClear }: EventLogPanelProps) {
  const [filter, setFilter] = useState<LogFilter>("ALL");

  const filteredLogs = useMemo(() => {
    if (filter === "ALL") return logs;
    if (filter === "PUMP") {
      return logs.filter(
        (l) => l.category === "PUMP_ON" || l.category === "PUMP_OFF"
      );
    }
    if (filter === "FAILSAFE") {
      return logs.filter(
        (l) =>
          l.category === "FAILSAFE_TIMEOUT" ||
          l.category === "FAILSAFE_RANGE" ||
          l.category === "SENSOR_RECOVERED"
      );
    }
    return logs.filter(
      (l) =>
        l.category === "CONFIG_UPDATED" ||
        l.category === "MODE_CHANGED" ||
        l.category === "SYSTEM"
    );
  }, [logs, filter]);

  const filters: Array<{ id: LogFilter; label: string }> = [
    { id: "ALL", label: "Semua" },
    { id: "PUMP", label: "Pompa" },
    { id: "FAILSAFE", label: "Fail-Safe" },
    { id: "SYSTEM", label: "Sistem" },
  ];

  return (
    <section
      aria-labelledby="event-log-heading"
      className="glass-panel flex flex-col rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-cyan-300">
            <History className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="event-log-heading"
              className="text-sm font-semibold text-slate-100"
            >
              Event Log Sistem
            </h2>
            <p className="text-xs text-slate-400">
              Riwayat otomatis pompa, fail-safe, & pemulihan sensor
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={logs.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/40 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Bersihkan</span>
        </button>
      </div>

      {/* Filter Pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              filter === item.id
                ? "border-cyan-400/45 bg-cyan-500/15 text-cyan-200"
                : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            {item.label}
          </button>
        ))}
        <span className="ml-auto tabular-nums-mono text-[11px] text-slate-500">
          {filteredLogs.length} kejadian
        </span>
      </div>

      {/* Scrollable Log Feed */}
      <div
        className="code-scroll mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-1"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {filteredLogs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-8 text-center text-xs text-slate-500">
            Belum ada catatan kejadian pada filter ini.
          </div>
        ) : (
          filteredLogs.map((entry) => {
            const sev = severityConfig[entry.severity];
            const Icon =
              entry.category === "PUMP_ON" || entry.category === "PUMP_OFF"
                ? Power
                : sev.icon;

            return (
              <div
                key={entry.id}
                className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-950/55 px-3 py-2.5 transition-colors hover:border-slate-700/80"
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${sev.badge}`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-100">
                      {entry.title}
                    </p>
                    <time className="tabular-nums-mono text-[11px] text-slate-400">
                      {entry.timeLabel}
                    </time>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    {entry.detail}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
