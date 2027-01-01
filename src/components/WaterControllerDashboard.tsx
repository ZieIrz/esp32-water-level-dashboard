"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import {
  DEFAULT_ESP32_CONFIG,
  Esp32Config,
  EventCategory,
  EventLogEntry,
  EventSeverity,
  OperatingMode,
  TelemetryPoint,
  evaluateEsp32Logic,
  formatTimeId,
  getEffectiveTankHeightCm,
  stepTankPhysics,
} from "@/lib/controller";
import {
  DEFAULT_LIVE_SETTINGS,
  LiveConnectionSettings,
  parseLivePayload,
} from "@/lib/live-client";
import { HeaderBar } from "./HeaderBar";
import { TankVisualizer } from "./TankVisualizer";
import { KpiGrid } from "./KpiGrid";
import { SimulationControls } from "./SimulationControls";
import { LiveConnectionPanel } from "./LiveConnectionPanel";
import { TelemetryChart } from "./TelemetryChart";
import { EventLogPanel } from "./EventLogPanel";
import { ConfigAndFirmwarePanel } from "./ConfigAndFirmwarePanel";
import { PinoutReferenceCard } from "./PinoutReferenceCard";

const MAX_TELEMETRY_POINTS = 60;
const MAX_EVENT_LOGS = 80;

function createEvent(
  category: EventCategory,
  severity: EventSeverity,
  title: string,
  detail: string,
  distanceCm: number | null,
  pumpOn: boolean
): EventLogEntry {
  const now = Date.now();
  return {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: now,
    timeLabel: formatTimeId(now),
    category,
    severity,
    title,
    detail,
    distanceCm,
    pumpOn,
  };
}

export function WaterControllerDashboard() {
  const [config, setConfig] = useState<Esp32Config>(DEFAULT_ESP32_CONFIG);
  const [mode, setMode] = useState<OperatingMode>("SIMULATION");
  const [autoSimulation, setAutoSimulation] = useState(true);
  const [visualMotionPaused, setVisualMotionPaused] = useState(false);

  const [fillRate, setFillRate] = useState(2.2);
  const [drainRate, setDrainRate] = useState(1.2);

  // Core ESP32 controller state
  const [distanceCm, setDistanceCm] = useState<number>(15.0);
  const [controllerState, setControllerState] = useState(() =>
    evaluateEsp32Logic(15.0, false, DEFAULT_ESP32_CONFIG)
  );

  // Telemetry history & event logs
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>(() => {
    const now = Date.now();
    return [
      {
        timeLabel: formatTimeId(now),
        timestamp: now,
        distanceCm: 15.0,
        rawDistanceCm: 15.0,
        pumpOnNumeric: 0,
        pumpOn: false,
        sensorStatus: "NORMAL",
      },
    ];
  });

  const [logs, setLogs] = useState<EventLogEntry[]>(() => [
    createEvent(
      "SYSTEM",
      "info",
      "Sistem Simulasi Dimulai",
      "ESP32 DevKit V1 siap berjalan dengan logika hysteresis (ON ≥ 20 cm, OFF ≤ 8 cm) & proteksi fail-safe.",
      15.0,
      false
    ),
  ]);

  // Live ESP32 connection state
  const [liveSettings, setLiveSettings] =
    useState<LiveConnectionSettings>(DEFAULT_LIVE_SETTINGS);
  const [liveConnected, setLiveConnected] = useState(false);
  const [liveConnecting, setLiveConnecting] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveActiveSession, setLiveActiveSession] = useState(false);

  // Refs for latest values inside intervals without recreating timers excessively
  const distanceRef = useRef(distanceCm);
  const pumpRef = useRef(controllerState.pumpOn);
  const statusRef = useRef(controllerState.sensorStatus);
  const configRef = useRef(config);
  const autoSimRef = useRef(autoSimulation);
  const fillRateRef = useRef(fillRate);
  const drainRateRef = useRef(drainRate);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    distanceRef.current = distanceCm;
  }, [distanceCm]);

  useEffect(() => {
    pumpRef.current = controllerState.pumpOn;
    statusRef.current = controllerState.sensorStatus;
  }, [controllerState]);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    autoSimRef.current = autoSimulation;
  }, [autoSimulation]);

  useEffect(() => {
    fillRateRef.current = fillRate;
    drainRateRef.current = drainRate;
  }, [fillRate, drainRate]);

  const effectiveTankHeightCm = useMemo(
    () => getEffectiveTankHeightCm(config),
    [config]
  );

  const appendLog = useCallback((entry: EventLogEntry) => {
    setLogs((prev) => [entry, ...prev].slice(0, MAX_EVENT_LOGS));
  }, []);

  const commitReading = useCallback(
    (nextDistanceCm: number, overridePumpOn?: boolean) => {
      const cfg = configRef.current;
      const prevPump = pumpRef.current;
      const prevStatus = statusRef.current;
      const now = Date.now();

      const evaluated = evaluateEsp32Logic(nextDistanceCm, prevPump, cfg, now);
      const nextState =
        typeof overridePumpOn === "boolean" && evaluated.sensorStatus === "NORMAL"
          ? { ...evaluated, pumpOn: overridePumpOn }
          : evaluated;

      // Update refs immediately so back-to-back ticks stay consistent
      distanceRef.current = nextDistanceCm;
      pumpRef.current = nextState.pumpOn;
      statusRef.current = nextState.sensorStatus;

      setDistanceCm(nextDistanceCm);
      setControllerState(nextState);

      // Emit state transition logs
      if (prevStatus === "NORMAL" && nextState.sensorStatus === "TIMEOUT") {
        appendLog(
          createEvent(
            "FAILSAFE_TIMEOUT",
            "warning",
            "Fail-Safe Aktif: Sensor Timeout",
            `pulseIn(ECHO) mengembalikan 0 µs (< 0 cm). Pompa otomatis dimatikan (GPIO ${cfg.relayPin} = LOW).`,
            null,
            false
          )
        );
      } else if (
        prevStatus === "NORMAL" &&
        nextState.sensorStatus === "OUT_OF_RANGE"
      ) {
        appendLog(
          createEvent(
            "FAILSAFE_RANGE",
            "danger",
            "Fail-Safe Aktif: Out of Range",
            `Pembacaan ${nextDistanceCm.toFixed(1)} cm melebihi batas 400 cm. Pompa otomatis dimatikan (GPIO ${cfg.relayPin} = LOW).`,
            nextDistanceCm,
            false
          )
        );
      } else if (
        prevStatus !== "NORMAL" &&
        nextState.sensorStatus === "NORMAL"
      ) {
        appendLog(
          createEvent(
            "SENSOR_RECOVERED",
            "info",
            "Sensor Kembali Normal",
            `Pembacaan ultrasonik pulih pada ${nextDistanceCm.toFixed(1)} cm. Kontrol hysteresis kembali aktif.`,
            nextDistanceCm,
            nextState.pumpOn
          )
        );
      }

      if (
        prevPump !== nextState.pumpOn &&
        nextState.sensorStatus === "NORMAL"
      ) {
        if (nextState.pumpOn) {
          appendLog(
            createEvent(
              "PUMP_ON",
              "success",
              "Pompa ON Otomatis",
              `Air turun (jarak ${nextDistanceCm.toFixed(1)} cm ≥ ${cfg.pumpOnDistanceCm.toFixed(1)} cm). Relay GPIO ${cfg.relayPin} set HIGH.`,
              nextDistanceCm,
              true
            )
          );
        } else {
          appendLog(
            createEvent(
              "PUMP_OFF",
              "info",
              "Pompa OFF Otomatis",
              `Air penuh (jarak ${nextDistanceCm.toFixed(1)} cm ≤ ${cfg.pumpOffDistanceCm.toFixed(1)} cm). Relay GPIO ${cfg.relayPin} set LOW.`,
              nextDistanceCm,
              false
            )
          );
        }
      }

      // Append telemetry sample
      setTelemetry((prev) => {
        const point: TelemetryPoint = {
          timeLabel: formatTimeId(now),
          timestamp: now,
          distanceCm:
            nextState.sensorStatus === "NORMAL"
              ? Number(nextDistanceCm.toFixed(2))
              : null,
          rawDistanceCm: nextDistanceCm,
          pumpOnNumeric: nextState.pumpOn ? 1 : 0,
          pumpOn: nextState.pumpOn,
          sensorStatus: nextState.sensorStatus,
        };
        return [...prev, point].slice(-MAX_TELEMETRY_POINTS);
      });
    },
    [appendLog]
  );

  // Simulation loop driven by SAMPLE_INTERVAL_MS
  useEffect(() => {
    if (mode !== "SIMULATION") return;
    const intervalMs = Math.max(100, config.sampleIntervalMs);
    const dtSeconds = intervalMs / 1000;

    const timer = window.setInterval(() => {
      const currentDist = distanceRef.current;
      const nextDist = autoSimRef.current
        ? stepTankPhysics(
            currentDist,
            pumpRef.current,
            dtSeconds,
            configRef.current,
            {
              fillRateCmPerSec: fillRateRef.current,
              drainRateCmPerSec: drainRateRef.current,
            }
          )
        : currentDist;

      commitReading(nextDist);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [mode, config.sampleIntervalMs, commitReading]);

  // Live ESP32 connection lifecycle (HTTP Polling / WebSocket)
  const disconnectLive = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setLiveActiveSession(false);
    setLiveConnected(false);
    setLiveConnecting(false);
  }, []);

  useEffect(() => {
    if (mode !== "LIVE" || !liveActiveSession) {
      return;
    }

    if (liveSettings.protocol === "MQTT_WSS") {
      return;
    }

    if (liveSettings.protocol === "HTTP_POLLING") {
      let cancelled = false;

      const pollOnce = async () => {
        try {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 3000);
          const response = await fetch(liveSettings.httpEndpoint, {
            signal: controller.signal,
            cache: "no-store",
          });
          window.clearTimeout(timeoutId);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const json: unknown = await response.json();
          const parsed = parseLivePayload(json);
          if (!parsed) {
            throw new Error("Format JSON tidak memiliki field distanceCm.");
          }
          if (!cancelled) {
            setLiveConnected(true);
            setLiveConnecting(false);
            setLiveError(null);
            commitReading(parsed.distanceCm, parsed.pumpOn);
          }
        } catch (err) {
          if (!cancelled) {
            setLiveConnected(false);
            setLiveConnecting(false);
            setLiveError(
              err instanceof Error
                ? `Gagal membaca endpoint ESP32 (${err.message}). Pastikan CORS aktif & perangkat berada di jaringan yang dapat dijangkau.`
                : "Koneksi HTTP ke ESP32 gagal."
            );
          }
        }
      };

      void pollOnce();
      const id = window.setInterval(
        () => void pollOnce(),
        Math.max(250, liveSettings.pollingIntervalMs)
      );
      return () => {
        cancelled = true;
        window.clearInterval(id);
      };
    }

    // WEBSOCKET
    try {
      const ws = new WebSocket(liveSettings.wsEndpoint);
      wsRef.current = ws;

      ws.onopen = () => {
        setLiveConnected(true);
        setLiveConnecting(false);
        setLiveError(null);
        appendLog(
          createEvent(
            "SYSTEM",
            "success",
            "WebSocket ESP32 Terhubung",
            `Menerima telemetri real-time dari ${liveSettings.wsEndpoint}.`,
            distanceRef.current,
            pumpRef.current
          )
        );
      };

      ws.onmessage = (event) => {
        try {
          const json: unknown = JSON.parse(String(event.data));
          const parsed = parseLivePayload(json);
          if (parsed) {
            commitReading(parsed.distanceCm, parsed.pumpOn);
          }
        } catch {
          // Abaikan frame non-JSON
        }
      };

      ws.onerror = () => {
        setLiveConnected(false);
        setLiveConnecting(false);
        setLiveError(
          "Koneksi WebSocket gagal. Periksa alamat ws:// atau wss:// dan pastikan server aktif."
        );
      };

      ws.onclose = () => {
        setLiveConnected(false);
        setLiveConnecting(false);
      };

      return () => {
        ws.close();
        wsRef.current = null;
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "URL WebSocket tidak valid.";
      window.queueMicrotask(() => {
        setLiveConnecting(false);
        setLiveConnected(false);
        setLiveError(message);
      });
    }
  }, [
    mode,
    liveActiveSession,
    liveSettings.protocol,
    liveSettings.httpEndpoint,
    liveSettings.wsEndpoint,
    liveSettings.pollingIntervalMs,
    commitReading,
    appendLog,
  ]);

  const handleModeChange = (nextMode: OperatingMode) => {
    if (nextMode === mode) return;
    if (nextMode === "SIMULATION") {
      disconnectLive();
    }
    setMode(nextMode);
    appendLog(
      createEvent(
        "MODE_CHANGED",
        "info",
        nextMode === "LIVE" ? "Beralih ke Mode Live ESP32" : "Beralih ke Mode Simulasi",
        nextMode === "LIVE"
          ? "Silakan atur endpoint HTTP JSON / WebSocket / MQTT WSS untuk membaca perangkat ESP32 asli."
          : "Simulator fisika tangki dan kontrol manual aktif kembali.",
        statusRef.current === "NORMAL" ? distanceRef.current : null,
        pumpRef.current
      )
    );
  };

  const handleLiveConnect = () => {
    if (liveSettings.protocol === "MQTT_WSS") {
      setLiveActiveSession(false);
      setLiveConnected(false);
      setLiveConnecting(false);
      setLiveError(
        "Preset MQTT over WSS siap digunakan dengan pustaka MQTT client (mis. mqtt.js). Untuk demo ini, gunakan HTTP JSON Polling atau WebSocket."
      );
      return;
    }
    setLiveConnected(false);
    setLiveConnecting(true);
    setLiveError(null);
    setLiveActiveSession(true);
  };

  const handleManualDistance = (val: number) => {
    setAutoSimulation(false);
    commitReading(val);
  };

  const handleTriggerLowWater = () => {
    const target = Number((config.pumpOnDistanceCm + 2.5).toFixed(1));
    commitReading(Math.min(400, target));
  };

  const handleTriggerFullWater = () => {
    const target = Number(Math.max(2.0, config.pumpOffDistanceCm - 1.5).toFixed(1));
    commitReading(target);
  };

  const handleTriggerTimeout = () => {
    setAutoSimulation(false);
    commitReading(-1.0);
  };

  const handleTriggerOutOfRange = () => {
    setAutoSimulation(false);
    commitReading(425.0);
  };

  const handleRecoverNormal = () => {
    const mid = Number(
      ((config.pumpOnDistanceCm + config.pumpOffDistanceCm) / 2).toFixed(1)
    );
    commitReading(mid);
  };

  const handleApplyConfig = (nextConfig: Esp32Config) => {
    setConfig(nextConfig);
    configRef.current = nextConfig;
    appendLog(
      createEvent(
        "CONFIG_UPDATED",
        "info",
        "Parameter Konfigurasi Diperbarui",
        `TRIG=${nextConfig.trigPin}, ECHO=${nextConfig.echoPin}, RELAY=${nextConfig.relayPin}, ON≥${nextConfig.pumpOnDistanceCm} cm, OFF≤${nextConfig.pumpOffDistanceCm} cm, Interval=${nextConfig.sampleIntervalMs} ms.`,
        statusRef.current === "NORMAL" ? distanceRef.current : null,
        pumpRef.current
      )
    );
    commitReading(distanceRef.current);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-screen w-full max-w-[1380px] flex-col gap-5 px-3 py-4 sm:px-6 sm:py-6">
        <HeaderBar
          mode={mode}
          onModeChange={handleModeChange}
          sensorStatus={controllerState.sensorStatus}
          liveConnected={liveConnected}
          visualMotionPaused={visualMotionPaused}
          onToggleVisualMotion={() => setVisualMotionPaused((p) => !p)}
          sampleIntervalMs={config.sampleIntervalMs}
        />

        <main className="flex flex-col gap-5">
          {/* KPI Telemetry Cards */}
          <KpiGrid
            state={controllerState}
            config={config}
            effectiveTankHeightCm={effectiveTankHeightCm}
          />

          {/* Hero Section: Tank Visualizer + Controls */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7 xl:col-span-8">
              <TankVisualizer
                state={controllerState}
                config={config}
                effectiveTankHeightCm={effectiveTankHeightCm}
                autoSimulation={mode === "SIMULATION" && autoSimulation}
                visualMotionPaused={visualMotionPaused}
              />
            </div>

            <div className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4">
              {mode === "SIMULATION" ? (
                <SimulationControls
                  distanceCm={distanceCm}
                  sensorStatus={controllerState.sensorStatus}
                  config={config}
                  autoSimulation={autoSimulation}
                  onToggleAutoSimulation={setAutoSimulation}
                  onManualDistanceChange={handleManualDistance}
                  onTriggerLowWater={handleTriggerLowWater}
                  onTriggerFullWater={handleTriggerFullWater}
                  onTriggerTimeout={handleTriggerTimeout}
                  onTriggerOutOfRange={handleTriggerOutOfRange}
                  onRecoverNormal={handleRecoverNormal}
                  fillRate={fillRate}
                  drainRate={drainRate}
                  onFillRateChange={setFillRate}
                  onDrainRateChange={setDrainRate}
                />
              ) : (
                <LiveConnectionPanel
                  settings={liveSettings}
                  onChange={setLiveSettings}
                  connected={liveConnected}
                  connecting={liveConnecting}
                  errorMessage={liveError}
                  onConnect={handleLiveConnect}
                  onDisconnect={disconnectLive}
                  onSwitchToSimulation={() => handleModeChange("SIMULATION")}
                />
              )}
            </div>
          </div>

          {/* Analytics Row: Chart + Event Log */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7 xl:col-span-8">
              <TelemetryChart data={telemetry} config={config} />
            </div>
            <div className="lg:col-span-5 xl:col-span-4">
              <EventLogPanel logs={logs} onClear={() => setLogs([])} />
            </div>
          </div>

          {/* Bottom Row: Config & Firmware Generator + Pinout Reference */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <ConfigAndFirmwarePanel
                config={config}
                onApplyConfig={handleApplyConfig}
              />
            </div>
            <div className="xl:col-span-4">
              <PinoutReferenceCard config={config} />
            </div>
          </div>
        </main>

        <footer className="mt-2 flex flex-col items-center justify-between gap-2 border-t border-slate-800/70 pt-4 pb-2 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <p>
            Automatic Water-Level Controller Dashboard • ESP32 DevKit V1 +
            HC-SR04 + Relay Active-High
          </p>
          <p className="font-mono text-[11px] text-slate-500">
            100% Client-Side • Siap Deploy di Vercel
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
