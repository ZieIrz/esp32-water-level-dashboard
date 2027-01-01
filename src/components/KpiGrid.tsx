"use client";

import { motion } from "framer-motion";
import {
  Activity,
  Droplets,
  Power,
  Ruler,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { ControllerState, Esp32Config } from "@/lib/controller";

interface KpiGridProps {
  state: ControllerState;
  config: Esp32Config;
  effectiveTankHeightCm: number;
}

export function KpiGrid({ state, config, effectiveTankHeightCm }: KpiGridProps) {
  const { distanceCm, pumpOn, sensorStatus, waterLevelPct, echoPulseUs } = state;

  const isTimeout = sensorStatus === "TIMEOUT";
  const isOutOfRange = sensorStatus === "OUT_OF_RANGE";

  const sensorCardStyle = isTimeout
    ? {
        border: "border-amber-400/40",
        badge: "bg-amber-500/15 text-amber-300 border-amber-400/35",
        text: "text-amber-300",
        label: "TIMEOUT",
        sub: "pulseIn = 0 µs • Fail-safe aktif",
        Icon: ShieldAlert,
      }
    : isOutOfRange
      ? {
          border: "border-rose-400/40",
          badge: "bg-rose-500/15 text-rose-300 border-rose-400/35",
          text: "text-rose-300",
          label: "OUT OF RANGE",
          sub: "Jarak > 400 cm • Fail-safe aktif",
          Icon: ShieldAlert,
        }
      : {
          border: "border-emerald-400/25",
          badge: "bg-emerald-500/15 text-emerald-300 border-emerald-400/35",
          text: "text-emerald-300",
          label: "NORMAL",
          sub: `ECHO ≈ ${echoPulseUs.toLocaleString("id-ID")} µs`,
          Icon: ShieldCheck,
        };

  const distanceDisplay = isTimeout
    ? "ERR"
    : `${distanceCm.toFixed(1)}`;

  const distanceSub = isTimeout
    ? "Tidak ada gema pantulan (< 0 cm)"
    : distanceCm >= config.pumpOnDistanceCm && !isOutOfRange
      ? `≥ ${config.pumpOnDistanceCm.toFixed(1)} cm (batas pompa ON)`
      : distanceCm <= config.pumpOffDistanceCm
        ? `≤ ${config.pumpOffDistanceCm.toFixed(1)} cm (batas pompa OFF)`
        : `Zona hysteresis (${config.pumpOffDistanceCm.toFixed(1)}–${config.pumpOnDistanceCm.toFixed(1)} cm)`;

  const levelDisplay = waterLevelPct === null ? "—" : `${waterLevelPct.toFixed(0)}`;

  return (
    <section
      aria-label="Ringkasan telemetri real-time"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* KPI 1: Jarak Sensor */}
      <motion.article
        layout
        className="glass-panel glass-panel-hover rounded-2xl p-4"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Jarak Sensor
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
            <Ruler className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span
            className={`tabular-nums-mono text-3xl font-semibold tracking-tight ${
              isTimeout
                ? "text-amber-300"
                : isOutOfRange
                  ? "text-rose-300"
                  : "text-slate-50"
            }`}
          >
            {distanceDisplay}
          </span>
          {!isTimeout && (
            <span className="tabular-nums-mono text-sm font-medium text-slate-400">
              cm
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-slate-400">{distanceSub}</p>
      </motion.article>

      {/* KPI 2: Persentase Level Air */}
      <motion.article
        layout
        className="glass-panel glass-panel-hover rounded-2xl p-4"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Level Air Tangki
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/10 text-sky-300">
            <Droplets className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="tabular-nums-mono text-3xl font-semibold tracking-tight text-cyan-300">
            {levelDisplay}
          </span>
          {waterLevelPct !== null && (
            <span className="tabular-nums-mono text-sm font-medium text-slate-400">
              %
            </span>
          )}
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-[width] duration-300"
            style={{ width: `${waterLevelPct ?? 0}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          Skala tangki 0–{effectiveTankHeightCm.toFixed(0)} cm (makin besar = air rendah)
        </p>
      </motion.article>

      {/* KPI 3: Status Pompa */}
      <motion.article
        layout
        className={`glass-panel glass-panel-hover rounded-2xl p-4 ${
          pumpOn ? "border-emerald-400/40" : ""
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Status Pompa
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              pumpOn
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_-4px_rgba(16,185,129,0.65)]"
                : "border-slate-700 bg-slate-800/70 text-slate-400"
            }`}
          >
            <Power className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <span
            className={`tabular-nums-mono text-3xl font-semibold tracking-tight ${
              pumpOn ? "text-emerald-300" : "text-slate-300"
            }`}
          >
            {pumpOn ? "ON" : "OFF"}
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 tabular-nums-mono text-[11px] font-medium ${
              pumpOn
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                : "border-slate-700 bg-slate-800/80 text-slate-400"
            }`}
          >
            GPIO {config.relayPin}: {pumpOn ? "HIGH" : "LOW"}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          {state.failSafeActive
            ? "Dimatikan paksa oleh fail-safe sensor"
            : pumpOn
              ? "Relay Active-High aktif, mengisi tangki"
              : "Standby menunggu jarak ≥ batas ON"}
        </p>
      </motion.article>

      {/* KPI 4: Status Sensor */}
      <motion.article
        layout
        className={`glass-panel glass-panel-hover rounded-2xl p-4 ${sensorCardStyle.border}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Status Sensor
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${sensorCardStyle.badge}`}
          >
            <sensorCardStyle.Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span
            className={`tabular-nums-mono text-2xl font-semibold tracking-tight sm:text-[1.7rem] ${sensorCardStyle.text}`}
          >
            {sensorCardStyle.label}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
          <Activity className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <span className="truncate">{sensorCardStyle.sub}</span>
        </div>
      </motion.article>
    </section>
  );
}
