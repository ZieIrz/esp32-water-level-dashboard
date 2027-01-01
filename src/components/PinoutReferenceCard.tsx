"use client";

import { AlertTriangle, Cable, Cpu, Zap } from "lucide-react";
import { Esp32Config } from "@/lib/controller";

interface PinoutReferenceCardProps {
  config: Esp32Config;
}

export function PinoutReferenceCard({ config }: PinoutReferenceCardProps) {
  const mappings = [
    {
      signal: "TRIG",
      target: `GPIO ${config.trigPin}`,
      mode: "OUTPUT",
      note: "Pulsa pemicu ultrasonik 10 µs",
      accent: "border-cyan-400/35 bg-cyan-500/10 text-cyan-300",
    },
    {
      signal: "ECHO",
      target: `GPIO ${config.echoPin}`,
      mode: "INPUT",
      note: "Pantulan pulseIn (gunakan 3.3V!)",
      accent: "border-sky-400/35 bg-sky-500/10 text-sky-300",
    },
    {
      signal: "RELAY",
      target: `GPIO ${config.relayPin}`,
      mode: "ACTIVE-HIGH",
      note: "HIGH = Pompa ON • LOW = OFF",
      accent: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
    },
  ];

  return (
    <section
      aria-labelledby="pinout-heading"
      className="glass-panel rounded-2xl p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-cyan-300">
            <Cable className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="pinout-heading"
              className="text-sm font-semibold text-slate-100"
            >
              Pinout & Wiring Reference
            </h2>
            <p className="text-xs text-slate-400">
              Skema koneksi standar ESP32 DevKit V1
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 tabular-nums-mono text-[11px] text-slate-300">
          <Cpu className="h-3 w-3 text-cyan-400" aria-hidden="true" />
          3.3V Logic
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {mappings.map((item) => (
          <div
            key={item.signal}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-950/60 px-3.5 py-2.5"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`tabular-nums-mono rounded-md border px-2 py-0.5 text-xs font-semibold ${item.accent}`}
              >
                {item.signal}
              </span>
              <span className="text-slate-500" aria-hidden="true">
                →
              </span>
              <span className="tabular-nums-mono text-sm font-medium text-slate-100">
                {item.target}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-xs text-slate-400 sm:inline">
                {item.note}
              </span>
              <span className="rounded bg-slate-800/90 px-1.5 py-0.5 tabular-nums-mono text-[10px] font-medium tracking-wide text-slate-300">
                {item.mode}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* HC-SR04 Voltage Divider Safety Notice */}
      <div className="mt-4 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5">
        <div className="flex items-start gap-2.5">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
            aria-hidden="true"
          />
          <div className="space-y-1 text-xs leading-relaxed text-amber-100/90">
            <p className="font-semibold text-amber-200">
              Catatan Pengaman Tegangan (HC-SR04 5V → ESP32 3.3V)
            </p>
            <p className="text-amber-100/80">
              Pin <code className="tabular-nums-mono font-semibold text-amber-200">ECHO</code>{" "}
              pada modul HC-SR04 standar mengeluarkan sinyal <strong>5V</strong>.
              Gunakan <strong>pembagi tegangan (voltage divider)</strong>{" "}
              <span className="tabular-nums-mono">R1 = 1 kΩ</span> (ke ECHO) &amp;{" "}
              <span className="tabular-nums-mono">R2 = 2 kΩ</span> (ke GND) agar
              tegangan ke <code className="tabular-nums-mono text-amber-200">GPIO {config.echoPin}</code>{" "}
              aman di ~<strong>3.33V</strong>.
            </p>
            <p className="flex items-center gap-1.5 pt-0.5 text-[11px] text-amber-200/80">
              <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />
              Alternatif aman: gunakan sensor ultrasonik versi 3.3V (HC-SR04P).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
