"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  RotateCcw,
  Settings2,
  Wifi,
} from "lucide-react";
import {
  DEFAULT_ESP32_CONFIG,
  Esp32Config,
  validateEsp32Config,
} from "@/lib/controller";
import { generateEsp32Firmware } from "@/lib/firmware";

interface ConfigAndFirmwarePanelProps {
  config: Esp32Config;
  onApplyConfig: (next: Esp32Config) => void;
}

type ActiveTab = "CONFIG" | "FIRMWARE";

export function ConfigAndFirmwarePanel({
  config,
  onApplyConfig,
}: ConfigAndFirmwarePanelProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("CONFIG");
  const [draft, setDraft] = useState<Esp32Config>(config);
  const [includeWifi, setIncludeWifi] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const validation = useMemo(() => validateEsp32Config(draft), [draft]);

  const firmwareCode = useMemo(
    () =>
      generateEsp32Firmware(validation.valid ? draft : config, {
        includeWifiJsonEndpoint: includeWifi,
      }),
    [draft, config, validation.valid, includeWifi]
  );

  const hasChanges = JSON.stringify(draft) !== JSON.stringify(config);

  const handleField = (key: keyof Esp32Config, rawValue: string) => {
    const parsed = Number(rawValue);
    setDraft((prev) => ({
      ...prev,
      [key]: rawValue === "" ? NaN : parsed,
    }));
    setSavedNotice(false);
  };

  const handleApply = () => {
    if (!validation.valid) return;
    onApplyConfig(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReset = () => {
    setDraft(DEFAULT_ESP32_CONFIG);
    onApplyConfig(DEFAULT_ESP32_CONFIG);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(firmwareCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement("textarea");
      textarea.value = firmwareCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadIno = () => {
    const blob = new Blob([firmwareCode], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = includeWifi
      ? "esp32_water_level_wifi.ino"
      : "esp32_water_level_controller.ino";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-labelledby="config-firmware-heading"
      className="glass-panel rounded-2xl p-5"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
            <Settings2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="config-firmware-heading"
              className="text-sm font-semibold text-slate-100"
            >
              Konfigurasi Parameter &amp; ESP32 Firmware Generator
            </h2>
            <p className="text-xs text-slate-400">
              Ubah pin &amp; batas hysteresis, lalu salin atau unduh file{" "}
              <code className="font-mono text-cyan-300">.ino</code> otomatis
            </p>
          </div>
        </div>

        {/* Tablist (shape + color underline indicator) */}
        <div
          role="tablist"
          aria-label="Panel konfigurasi dan generator kode"
          className="flex border-b border-slate-800"
        >
          <button
            type="button"
            role="tab"
            id="tab-config"
            aria-selected={activeTab === "CONFIG"}
            onClick={() => setActiveTab("CONFIG")}
            className={`iot-tab inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              activeTab === "CONFIG"
                ? "text-cyan-200"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Parameter</span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-firmware"
            aria-selected={activeTab === "FIRMWARE"}
            onClick={() => setActiveTab("FIRMWARE")}
            className={`iot-tab inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              activeTab === "FIRMWARE"
                ? "text-cyan-200"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Firmware Generator (.ino)</span>
          </button>
        </div>
      </div>

      {/* Tab Panel 1: Parameter Configuration */}
      <div
        role="tabpanel"
        aria-labelledby="tab-config"
        hidden={activeTab !== "CONFIG"}
        className="mt-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* TRIG_PIN */}
          <div>
            <label
              htmlFor="cfg-trig"
              className="block font-mono text-[11px] font-medium text-cyan-300"
            >
              TRIG_PIN (GPIO)
            </label>
            <input
              id="cfg-trig"
              type="number"
              min={0}
              max={39}
              step={1}
              value={Number.isNaN(draft.trigPin) ? "" : draft.trigPin}
              onChange={(e) => handleField("trigPin", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            {validation.errors.trigPin && (
              <p className="mt-1 text-[11px] text-rose-300">
                {validation.errors.trigPin}
              </p>
            )}
          </div>

          {/* ECHO_PIN */}
          <div>
            <label
              htmlFor="cfg-echo"
              className="block font-mono text-[11px] font-medium text-sky-300"
            >
              ECHO_PIN (GPIO)
            </label>
            <input
              id="cfg-echo"
              type="number"
              min={0}
              max={39}
              step={1}
              value={Number.isNaN(draft.echoPin) ? "" : draft.echoPin}
              onChange={(e) => handleField("echoPin", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            {validation.errors.echoPin && (
              <p className="mt-1 text-[11px] text-rose-300">
                {validation.errors.echoPin}
              </p>
            )}
          </div>

          {/* RELAY_PIN */}
          <div>
            <label
              htmlFor="cfg-relay"
              className="block font-mono text-[11px] font-medium text-emerald-300"
            >
              RELAY_PIN (GPIO)
            </label>
            <input
              id="cfg-relay"
              type="number"
              min={0}
              max={39}
              step={1}
              value={Number.isNaN(draft.relayPin) ? "" : draft.relayPin}
              onChange={(e) => handleField("relayPin", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            {validation.errors.relayPin && (
              <p className="mt-1 text-[11px] text-rose-300">
                {validation.errors.relayPin}
              </p>
            )}
          </div>

          {/* SAMPLE_INTERVAL_MS */}
          <div>
            <label
              htmlFor="cfg-sample"
              className="block font-mono text-[11px] font-medium text-slate-300"
            >
              SAMPLE_INTERVAL_MS
            </label>
            <input
              id="cfg-sample"
              type="number"
              min={100}
              max={10000}
              step={50}
              value={
                Number.isNaN(draft.sampleIntervalMs)
                  ? ""
                  : draft.sampleIntervalMs
              }
              onChange={(e) => handleField("sampleIntervalMs", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            {validation.errors.sampleIntervalMs && (
              <p className="mt-1 text-[11px] text-rose-300">
                {validation.errors.sampleIntervalMs}
              </p>
            )}
          </div>

          {/* PUMP_OFF_DISTANCE_CM */}
          <div>
            <label
              htmlFor="cfg-pump-off"
              className="block font-mono text-[11px] font-medium text-emerald-300"
            >
              PUMP_OFF_DISTANCE_CM
            </label>
            <input
              id="cfg-pump-off"
              type="number"
              min={2}
              max={399}
              step={0.5}
              value={
                Number.isNaN(draft.pumpOffDistanceCm)
                  ? ""
                  : draft.pumpOffDistanceCm
              }
              onChange={(e) => handleField("pumpOffDistanceCm", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Air penuh → Pompa OFF (≤ cm)
            </p>
            {validation.errors.pumpOffDistanceCm && (
              <p className="mt-1 text-[11px] text-rose-300">
                {validation.errors.pumpOffDistanceCm}
              </p>
            )}
          </div>

          {/* PUMP_ON_DISTANCE_CM */}
          <div>
            <label
              htmlFor="cfg-pump-on"
              className="block font-mono text-[11px] font-medium text-amber-300"
            >
              PUMP_ON_DISTANCE_CM
            </label>
            <input
              id="cfg-pump-on"
              type="number"
              min={3}
              max={400}
              step={0.5}
              value={
                Number.isNaN(draft.pumpOnDistanceCm)
                  ? ""
                  : draft.pumpOnDistanceCm
              }
              onChange={(e) => handleField("pumpOnDistanceCm", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Air rendah → Pompa ON (≥ cm)
            </p>
            {validation.errors.pumpOnDistanceCm && (
              <p className="mt-1 text-[11px] text-rose-300">
                {validation.errors.pumpOnDistanceCm}
              </p>
            )}
          </div>

          {/* ECHO_TIMEOUT_US */}
          <div className="sm:col-span-2">
            <label
              htmlFor="cfg-timeout"
              className="block font-mono text-[11px] font-medium text-slate-300"
            >
              ECHO_TIMEOUT_US (µs)
            </label>
            <input
              id="cfg-timeout"
              type="number"
              min={5000}
              max={100000}
              step={1000}
              value={
                Number.isNaN(draft.echoTimeoutUs) ? "" : draft.echoTimeoutUs
              }
              onChange={(e) => handleField("echoTimeoutUs", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 tabular-nums-mono text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Jangkauan teoritis maks: ±
              {Number.isFinite(draft.echoTimeoutUs)
                ? ((draft.echoTimeoutUs * 0.0343) / 2).toFixed(0)
                : 0}{" "}
              cm
            </p>
            {validation.errors.echoTimeoutUs && (
              <p className="mt-1 text-[11px] text-rose-300">
                {validation.errors.echoTimeoutUs}
              </p>
            )}
          </div>
        </div>

        {/* Validation Warnings */}
        {validation.warnings.length > 0 && (
          <div className="mt-4 space-y-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            {validation.warnings.map((w) => (
              <div key={w} className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
          <div className="text-xs text-slate-400">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Parameter diterapkan ke simulasi &amp; kode firmware!
              </span>
            ) : !validation.valid ? (
              <span className="font-medium text-rose-300">
                Perbaiki kesalahan validasi sebelum menerapkan parameter.
              </span>
            ) : (
              <span>
                Pastikan{" "}
                <code className="font-mono text-emerald-300">
                  PUMP_OFF_DISTANCE_CM
                </code>{" "}
                &lt;{" "}
                <code className="font-mono text-amber-300">
                  PUMP_ON_DISTANCE_CM
                </code>
                .
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Default</span>
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={!validation.valid || !hasChanges}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Terapkan ke Simulator &amp; Kode</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab Panel 2: Live ESP32 Firmware Generator */}
      <div
        role="tabpanel"
        aria-labelledby="tab-firmware"
        hidden={activeTab !== "FIRMWARE"}
        className="mt-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={includeWifi}
              onChange={(e) => setIncludeWifi(e.target.checked)}
              className="iot-switch-native h-3.5 w-3.5 rounded"
            />
            <Wifi className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Sertakan Wi-Fi + Endpoint HTTP JSON (/telemetry)</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadIno}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download .ino</span>
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
          <div className="flex items-center justify-between border-b border-slate-800/90 bg-slate-900/70 px-4 py-2 text-[11px] font-mono text-slate-400">
            <span>
              {includeWifi
                ? "esp32_water_level_wifi.ino"
                : "esp32_water_level_controller.ino"}
            </span>
            <span>Arduino C++ • ESP32 DevKit V1</span>
          </div>
          <pre className="code-scroll max-h-[420px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
            <code>{firmwareCode}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
