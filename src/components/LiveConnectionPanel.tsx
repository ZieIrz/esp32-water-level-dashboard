"use client";

import { AlertCircle, CheckCircle2, Globe, Plug, PlugZap, Radio, Server } from "lucide-react";
import { LiveProtocol } from "@/lib/controller";
import { LiveConnectionSettings } from "@/lib/live-client";

interface LiveConnectionPanelProps {
  settings: LiveConnectionSettings;
  onChange: (settings: LiveConnectionSettings) => void;
  connected: boolean;
  connecting: boolean;
  errorMessage: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
  onSwitchToSimulation: () => void;
}

export function LiveConnectionPanel({
  settings,
  onChange,
  connected,
  connecting,
  errorMessage,
  onConnect,
  onDisconnect,
  onSwitchToSimulation,
}: LiveConnectionPanelProps) {
  const protocols: Array<{ id: LiveProtocol; label: string; icon: typeof Globe }> = [
    { id: "HTTP_POLLING", label: "HTTP JSON", icon: Globe },
    { id: "WEBSOCKET", label: "WebSocket", icon: Radio },
    { id: "MQTT_WSS", label: "MQTT WSS", icon: Server },
  ];

  return (
    <section
      aria-labelledby="live-esp-heading"
      className="glass-panel flex flex-col gap-4 rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
            <PlugZap className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="live-esp-heading"
              className="text-sm font-semibold text-slate-100"
            >
              Integrasi Live ESP32 (Opsional)
            </h2>
            <p className="text-xs text-slate-400">
              Siap dihubungkan jika ESP32 sudah dilengkapi Wi-Fi
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
            connected
              ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
              : "border-slate-700 bg-slate-900 text-slate-400"
          }`}
        >
          {connected ? (
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Plug className="h-3 w-3" aria-hidden="true" />
          )}
          {connected ? "Terhubung" : "Terputus"}
        </span>
      </div>

      {/* Protocol Selector */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
        {protocols.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange({ ...settings, protocol: p.id })}
            aria-pressed={settings.protocol === p.id}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              settings.protocol === p.id
                ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-inset ring-emerald-400/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <p.icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{p.label}</span>
          </button>
        ))}
      </div>

      {/* Protocol Inputs */}
      {settings.protocol === "HTTP_POLLING" && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="http-endpoint"
              className="block text-xs font-medium text-slate-300"
            >
              Endpoint HTTP JSON Polling
            </label>
            <input
              id="http-endpoint"
              type="url"
              value={settings.httpEndpoint}
              onChange={(e) =>
                onChange({ ...settings, httpEndpoint: e.target.value })
              }
              placeholder="http://192.168.1.50/telemetry"
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              ESP32 dan perangkat yang membuka dashboard harus berada di jaringan
              yang sama. Saat dashboard HTTPS meminta akses ke IP lokal, izinkan
              permintaan Local Network di browser.
            </p>
          </div>
          <div>
            <label
              htmlFor="poll-interval"
              className="block text-xs font-medium text-slate-300"
            >
              Interval Polling (ms)
            </label>
            <input
              id="poll-interval"
              type="number"
              min={250}
              max={10000}
              step={250}
              value={settings.pollingIntervalMs}
              onChange={(e) =>
                onChange({
                  ...settings,
                  pollingIntervalMs: Math.max(
                    250,
                    Number(e.target.value) || 1000
                  ),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>
      )}

      {settings.protocol === "WEBSOCKET" && (
        <div>
          <label
            htmlFor="ws-endpoint"
            className="block text-xs font-medium text-slate-300"
          >
            URL WebSocket Server ESP32
          </label>
          <input
            id="ws-endpoint"
            type="url"
            value={settings.wsEndpoint}
            onChange={(e) =>
              onChange({ ...settings, wsEndpoint: e.target.value })
            }
            placeholder="ws://192.168.1.50:81/ws"
            className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Catatan: jika diakses dari Vercel (HTTPS), browser mewajibkan endpoint{" "}
            <code className="font-mono text-cyan-300">wss://</code>.
          </p>
        </div>
      )}

      {settings.protocol === "MQTT_WSS" && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="mqtt-broker"
              className="block text-xs font-medium text-slate-300"
            >
              Broker MQTT over WSS
            </label>
            <input
              id="mqtt-broker"
              type="url"
              value={settings.mqttBrokerWss}
              onChange={(e) =>
                onChange({ ...settings, mqttBrokerWss: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="mqtt-topic"
              className="block text-xs font-medium text-slate-300"
            >
              Topik Subscribe
            </label>
            <input
              id="mqtt-topic"
              type="text"
              value={settings.mqttTopic}
              onChange={(e) =>
                onChange({ ...settings, mqttTopic: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <p className="rounded-lg border border-cyan-400/25 bg-cyan-500/10 p-2.5 text-[11px] text-cyan-200/90">
            Preset MQTT over WSS siap dipasang ke klien WebSocket broker (seperti
            EMQX / HiveMQ Cloud) tanpa env rahasia. Untuk koneksi langsung di
            build ini, gunakan <strong>HTTP JSON</strong> atau{" "}
            <strong>WebSocket</strong>.
          </p>
        </div>
      )}

      {/* Expected JSON Format */}
      <div className="rounded-xl border border-slate-800/90 bg-slate-950/80 p-3">
        <p className="text-[11px] font-medium text-slate-400">
          Format payload JSON yang diharapkan dari ESP32:
        </p>
        <pre className="mt-1.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-cyan-200">
{`{
  "distanceCm": 16.4,
  "pumpOn": true,
  "status": "NORMAL"
}`}
        </pre>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {connected || connecting ? (
          <button
            type="button"
            onClick={onDisconnect}
            className="flex-1 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            Putuskan Koneksi
          </button>
        ) : (
          <button
            type="button"
            onClick={onConnect}
            className="flex-1 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Hubungkan ke ESP32
          </button>
        )}
        <button
          type="button"
          onClick={onSwitchToSimulation}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          Kembali ke Simulasi
        </button>
      </div>
    </section>
  );
}
