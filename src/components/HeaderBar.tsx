"use client";

import { Cpu, Pause, Play, Radio, SlidersHorizontal, Wifi } from "lucide-react";
import { OperatingMode, SensorStatus } from "@/lib/controller";

interface HeaderBarProps {
  mode: OperatingMode;
  onModeChange: (mode: OperatingMode) => void;
  sensorStatus: SensorStatus;
  liveConnected: boolean;
  visualMotionPaused: boolean;
  onToggleVisualMotion: () => void;
  sampleIntervalMs: number;
}

export function HeaderBar({
  mode,
  onModeChange,
  sensorStatus,
  liveConnected,
  visualMotionPaused,
  onToggleVisualMotion,
  sampleIntervalMs,
}: HeaderBarProps) {
  const statusPill =
    sensorStatus === "TIMEOUT"
      ? {
          label: "Sensor Timeout",
          cls: "border-amber-400/35 bg-amber-500/10 text-amber-300",
          dot: "bg-amber-400",
        }
      : sensorStatus === "OUT_OF_RANGE"
        ? {
            label: "Out of Range",
            cls: "border-rose-400/35 bg-rose-500/10 text-rose-300",
            dot: "bg-rose-400",
          }
        : mode === "LIVE" && !liveConnected
          ? {
              label: "Menunggu ESP32",
              cls: "border-slate-500/40 bg-slate-800/70 text-slate-300",
              dot: "bg-slate-400",
            }
          : {
              label: mode === "LIVE" ? "ESP32 Terhubung" : "Simulasi Aktif",
              cls: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
              dot: "bg-emerald-400",
            };

  return (
    <header className="glass-panel sticky top-3 z-30 rounded-2xl px-4 py-3 sm:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand & Hardware Identity */}
        <div className="flex items-start gap-3 sm:items-center">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300 shadow-[0_0_24px_-6px_rgba(34,211,238,0.55)]">
            <Cpu className="h-5 w-5" aria-hidden="true" />
            <span
              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-950 ${statusPill.dot} ${
                visualMotionPaused ? "" : "anim-pulse-dot"
              }`}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
                Automatic Water-Level Controller
              </h1>
              <span className="tabular-nums-mono rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
                ESP32 DevKit V1
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Monitor, simulasi logika hysteresis & fail-safe ultrasonik (interval{" "}
              <span className="tabular-nums-mono text-slate-300">
                {sampleIntervalMs} ms
              </span>
              )
            </p>
          </div>
        </div>

        {/* Mode Switcher & Status Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div
            className="inline-flex items-center rounded-xl border border-slate-700/70 bg-slate-950/75 p-1"
            role="group"
            aria-label="Pilih mode operasi"
          >
            <button
              type="button"
              onClick={() => onModeChange("SIMULATION")}
              aria-pressed={mode === "SIMULATION"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                mode === "SIMULATION"
                  ? "bg-cyan-500/20 text-cyan-200 ring-1 ring-inset ring-cyan-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simulasi</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange("LIVE")}
              aria-pressed={mode === "LIVE"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                mode === "LIVE"
                  ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-inset ring-emerald-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Live ESP32</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleVisualMotion}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/75 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            title={
              visualMotionPaused
                ? "Lanjutkan animasi tangki & sonar"
                : "Jeda animasi tangki & sonar"
            }
          >
            {visualMotionPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span className="hidden sm:inline">Putar Animasi</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span className="hidden sm:inline">Jeda Animasi</span>
              </>
            )}
          </button>

          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium ${statusPill.cls}`}
            role="status"
            aria-live="polite"
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{statusPill.label}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
