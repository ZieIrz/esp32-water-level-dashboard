"use client";

import type { CSSProperties } from "react";
import {
  AlertOctagon,
  ArrowDownCircle,
  ArrowUpCircle,
  Clock,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  Esp32Config,
  MAX_VALID_DISTANCE_CM,
  MIN_VALID_DISTANCE_CM,
  SensorStatus,
} from "@/lib/controller";

interface SimulationControlsProps {
  distanceCm: number;
  sensorStatus: SensorStatus;
  config: Esp32Config;
  autoSimulation: boolean;
  onToggleAutoSimulation: (next: boolean) => void;
  onManualDistanceChange: (distanceCm: number) => void;
  onTriggerLowWater: () => void;
  onTriggerFullWater: () => void;
  onTriggerTimeout: () => void;
  onTriggerOutOfRange: () => void;
  onRecoverNormal: () => void;
  fillRate: number;
  drainRate: number;
  onFillRateChange: (rate: number) => void;
  onDrainRateChange: (rate: number) => void;
}

export function SimulationControls({
  distanceCm,
  sensorStatus,
  config,
  autoSimulation,
  onToggleAutoSimulation,
  onManualDistanceChange,
  onTriggerLowWater,
  onTriggerFullWater,
  onTriggerTimeout,
  onTriggerOutOfRange,
  onRecoverNormal,
  fillRate,
  drainRate,
  onFillRateChange,
  onDrainRateChange,
}: SimulationControlsProps) {
  const sliderValue =
    sensorStatus === "TIMEOUT"
      ? 0
      : Math.max(MIN_VALID_DISTANCE_CM, Math.min(450, distanceCm));

  const sliderStyle = {
    "--attr-min": 0,
    "--attr-max": 400,
    "--control-value": Math.min(400, sliderValue),
    "--slider-fill-color":
      sensorStatus === "TIMEOUT"
        ? "#f59e0b"
        : sensorStatus === "OUT_OF_RANGE"
          ? "#f43f5e"
          : "#22d3ee",
  } as CSSProperties;

  return (
    <section
      aria-labelledby="sim-controls-heading"
      className="glass-panel flex flex-col gap-5 rounded-2xl p-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="sim-controls-heading"
              className="text-sm font-semibold text-slate-100"
            >
              Kontrol Mode Simulasi
            </h2>
            <p className="text-xs text-slate-400">
              Uji hysteresis &amp; proteksi fail-safe ESP32 secara interaktif
            </p>
          </div>
        </div>
      </div>

      {/* Auto-Simulation Switch */}
      <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3.5">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
              <Play className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              Auto-Simulation (Fisika Tangki)
            </span>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
              Saat pompa ON air naik otomatis; saat pompa OFF air turun perlahan
              (simulasi pemakaian).
            </p>
          </div>
          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              role="switch"
              aria-checked={autoSimulation}
              checked={autoSimulation}
              onChange={(e) => onToggleAutoSimulation(e.target.checked)}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full border border-slate-700 bg-slate-800 transition-colors peer-checked:border-emerald-400/60 peer-checked:bg-emerald-500/30 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan-400" />
            <span className="pointer-events-none absolute left-1 h-4 w-4 rounded-full bg-slate-400 transition-transform peer-checked:translate-x-5 peer-checked:bg-emerald-300" />
          </span>
        </label>

        {autoSimulation && (
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3">
            <div>
              <label
                htmlFor="fill-rate-input"
                className="flex items-center justify-between text-[11px] text-slate-400"
              >
                <span>Laju Isi</span>
                <span className="tabular-nums-mono text-emerald-300">
                  {fillRate.toFixed(1)} cm/dtk
                </span>
              </label>
              <input
                id="fill-rate-input"
                type="number"
                min={0.5}
                max={10}
                step={0.5}
                value={fillRate}
                onChange={(e) =>
                  onFillRateChange(
                    Math.max(0.5, Math.min(10, Number(e.target.value) || 0.5))
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 tabular-nums-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="drain-rate-input"
                className="flex items-center justify-between text-[11px] text-slate-400"
              >
                <span>Laju Pakai</span>
                <span className="tabular-nums-mono text-cyan-300">
                  {drainRate.toFixed(1)} cm/dtk
                </span>
              </label>
              <input
                id="drain-rate-input"
                type="number"
                min={0.2}
                max={8}
                step={0.2}
                value={drainRate}
                onChange={(e) =>
                  onDrainRateChange(
                    Math.max(0.2, Math.min(8, Number(e.target.value) || 0.2))
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 tabular-nums-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Manual Distance Slider */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="distance-slider"
            className="text-xs font-medium text-slate-200"
          >
            Slider Manual Jarak Sensor (0–400 cm)
          </label>
          <span
            className={`tabular-nums-mono rounded-md border px-2 py-0.5 text-xs font-semibold ${
              sensorStatus === "TIMEOUT"
                ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                : sensorStatus === "OUT_OF_RANGE"
                  ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                  : "border-cyan-400/35 bg-cyan-500/10 text-cyan-200"
            }`}
          >
            {sensorStatus === "TIMEOUT"
              ? "TIMEOUT (-1)"
              : `${distanceCm.toFixed(1)} cm`}
          </span>
        </div>

        <input
          id="distance-slider"
          type="range"
          min={MIN_VALID_DISTANCE_CM}
          max={MAX_VALID_DISTANCE_CM}
          step={0.5}
          value={Math.min(MAX_VALID_DISTANCE_CM, sliderValue)}
          aria-valuetext={
            sensorStatus === "TIMEOUT"
              ? "Sensor timeout"
              : `${distanceCm.toFixed(1)} sentimeter`
          }
          onChange={(e) => onManualDistanceChange(Number(e.target.value))}
          className="iot-slider mt-1"
          style={sliderStyle}
        />

        <div className="flex justify-between tabular-nums-mono text-[10px] text-slate-500">
          <span>0 cm (Penuh)</span>
          <span>200 cm</span>
          <span>400 cm (Batas)</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-400">
          Menggeser slider otomatis menjeda Auto-Simulation agar Anda bisa menguji
          titik batas secara presisi.
        </p>
      </div>

      {/* Quick Test Buttons */}
      <div>
        <p className="mb-2 text-xs font-medium text-slate-300">
          Tombol Uji Cepat (Hysteresis &amp; Fail-Safe)
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onTriggerLowWater}
            className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2.5 text-left text-xs font-medium text-amber-200 transition-colors hover:border-amber-400/60 hover:bg-amber-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <ArrowDownCircle className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-semibold">Trigger Air Rendah</span>
              <span className="tabular-nums-mono text-[10px] text-amber-300/80">
                ≥ {config.pumpOnDistanceCm.toFixed(0)} cm → Pompa ON
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onTriggerFullWater}
            className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2.5 text-left text-xs font-medium text-emerald-200 transition-colors hover:border-emerald-400/60 hover:bg-emerald-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <ArrowUpCircle className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-semibold">Trigger Air Penuh</span>
              <span className="tabular-nums-mono text-[10px] text-emerald-300/80">
                ≤ {config.pumpOffDistanceCm.toFixed(0)} cm → Pompa OFF
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onTriggerTimeout}
            className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-slate-900/80 px-3 py-2.5 text-left text-xs font-medium text-amber-200 transition-colors hover:border-amber-400/60 hover:bg-amber-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <Clock className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-semibold">Simulasi Timeout</span>
              <span className="tabular-nums-mono text-[10px] text-slate-400">
                pulseIn = 0 → Fail-Safe
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onTriggerOutOfRange}
            className="flex items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2.5 text-left text-xs font-medium text-rose-200 transition-colors hover:border-rose-400/60 hover:bg-rose-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            <AlertOctagon className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-semibold">Out of Range</span>
              <span className="tabular-nums-mono text-[10px] text-rose-300/80">
                &gt; 400 cm → Fail-Safe
              </span>
            </span>
          </button>
        </div>

        {sensorStatus !== "NORMAL" && (
          <button
            type="button"
            onClick={onRecoverNormal}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pulihkan Pembacaan Normal</span>
          </button>
        )}
      </div>
    </section>
  );
}
