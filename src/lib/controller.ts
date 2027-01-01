export type SensorStatus = "NORMAL" | "TIMEOUT" | "OUT_OF_RANGE";

export type OperatingMode = "SIMULATION" | "LIVE";

export type LiveProtocol = "HTTP_POLLING" | "WEBSOCKET" | "MQTT_WSS";

export interface Esp32Config {
  trigPin: number;
  echoPin: number;
  relayPin: number;
  pumpOnDistanceCm: number;
  pumpOffDistanceCm: number;
  echoTimeoutUs: number;
  sampleIntervalMs: number;
  tankHeightCm: number;
}

export const DEFAULT_ESP32_CONFIG: Esp32Config = {
  trigPin: 5,
  echoPin: 18,
  relayPin: 23,
  pumpOnDistanceCm: 20.0,
  pumpOffDistanceCm: 8.0,
  echoTimeoutUs: 30000,
  sampleIntervalMs: 500,
  tankHeightCm: 30.0,
};

export interface ConfigValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  warnings: string[];
}

export interface ControllerState {
  distanceCm: number;
  pumpOn: boolean;
  sensorStatus: SensorStatus;
  waterLevelPct: number | null;
  lastUpdated: number;
  failSafeActive: boolean;
  hysteresisZone: "LOW_TRIGGER" | "HIGH_TRIGGER" | "DEADBAND" | "FAIL_SAFE";
  echoPulseUs: number;
}

export interface TelemetryPoint {
  timeLabel: string;
  timestamp: number;
  distanceCm: number | null;
  rawDistanceCm: number;
  pumpOnNumeric: number; // 1 = ON, 0 = OFF
  pumpOn: boolean;
  sensorStatus: SensorStatus;
}

export type EventCategory =
  | "PUMP_ON"
  | "PUMP_OFF"
  | "FAILSAFE_TIMEOUT"
  | "FAILSAFE_RANGE"
  | "SENSOR_RECOVERED"
  | "CONFIG_UPDATED"
  | "MODE_CHANGED"
  | "SYSTEM";

export type EventSeverity = "info" | "success" | "warning" | "danger";

export interface EventLogEntry {
  id: string;
  timestamp: number;
  timeLabel: string;
  category: EventCategory;
  severity: EventSeverity;
  title: string;
  detail: string;
  distanceCm: number | null;
  pumpOn: boolean;
}

export const MIN_VALID_DISTANCE_CM = 0;
export const MAX_VALID_DISTANCE_CM = 400;

export function getEffectiveTankHeightCm(config: Esp32Config): number {
  const minForThresholds = Math.ceil((config.pumpOnDistanceCm * 1.4) / 5) * 5;
  return Math.max(config.tankHeightCm, minForThresholds, 25);
}

export function classifySensorStatus(distanceCm: number): SensorStatus {
  if (!Number.isFinite(distanceCm) || distanceCm < MIN_VALID_DISTANCE_CM) {
    return "TIMEOUT";
  }
  if (distanceCm > MAX_VALID_DISTANCE_CM) {
    return "OUT_OF_RANGE";
  }
  return "NORMAL";
}

/**
 * Menghitung durasi pulsa ECHO (mikrodetik) yang sesuai dengan jarak HC-SR04.
 * Rumus standar: distance_cm = (duration_us * 0.0343) / 2
 */
export function distanceToEchoPulseUs(
  distanceCm: number,
  echoTimeoutUs: number
): number {
  if (!Number.isFinite(distanceCm) || distanceCm < 0) {
    return 0;
  }
  const pulse = Math.round((distanceCm * 2) / 0.0343);
  return pulse > echoTimeoutUs ? 0 : pulse;
}

export function calculateWaterLevelPct(
  distanceCm: number,
  status: SensorStatus,
  tankHeightCm: number
): number | null {
  if (status !== "NORMAL" || tankHeightCm <= 0) {
    return null;
  }
  const raw = ((tankHeightCm - distanceCm) / tankHeightCm) * 100;
  return Math.max(0, Math.min(100, raw));
}

/**
 * Implementasi persis logika kontrol hysteresis & fail-safe ESP32:
 * - Timeout (< 0 cm) atau Out of Range (> 400 cm) => setPump(false)
 * - distanceCm >= PUMP_ON_DISTANCE_CM => setPump(true)
 * - distanceCm <= PUMP_OFF_DISTANCE_CM => setPump(false)
 * - Di antara keduanya => pertahankan state pompa sebelumnya (hysteresis)
 */
export function evaluateEsp32Logic(
  distanceCm: number,
  previousPumpOn: boolean,
  config: Esp32Config,
  now: number = Date.now()
): ControllerState {
  const sensorStatus = classifySensorStatus(distanceCm);
  const effectiveHeight = getEffectiveTankHeightCm(config);
  const echoPulseUs =
    sensorStatus === "TIMEOUT"
      ? 0
      : distanceToEchoPulseUs(distanceCm, config.echoTimeoutUs);

  if (sensorStatus !== "NORMAL") {
    return {
      distanceCm,
      pumpOn: false,
      sensorStatus,
      waterLevelPct: null,
      lastUpdated: now,
      failSafeActive: true,
      hysteresisZone: "FAIL_SAFE",
      echoPulseUs,
    };
  }

  let nextPumpOn = previousPumpOn;
  let hysteresisZone: ControllerState["hysteresisZone"] = "DEADBAND";

  if (distanceCm >= config.pumpOnDistanceCm) {
    nextPumpOn = true;
    hysteresisZone = "LOW_TRIGGER";
  } else if (distanceCm <= config.pumpOffDistanceCm) {
    nextPumpOn = false;
    hysteresisZone = "HIGH_TRIGGER";
  }

  return {
    distanceCm,
    pumpOn: nextPumpOn,
    sensorStatus,
    waterLevelPct: calculateWaterLevelPct(
      distanceCm,
      sensorStatus,
      effectiveHeight
    ),
    lastUpdated: now,
    failSafeActive: false,
    hysteresisZone,
    echoPulseUs,
  };
}

/**
 * Langkah fisika tangki air untuk mode Auto-Simulation.
 * Jarak mengecil saat pompa ON (air naik), jarak membesar saat pompa OFF (air turun).
 */
export function stepTankPhysics(
  currentDistanceCm: number,
  pumpOn: boolean,
  dtSeconds: number,
  config: Esp32Config,
  options: { fillRateCmPerSec: number; drainRateCmPerSec: number }
): number {
  const status = classifySensorStatus(currentDistanceCm);
  if (status !== "NORMAL") {
    return currentDistanceCm;
  }
  const effectiveHeight = getEffectiveTankHeightCm(config);
  const delta = pumpOn
    ? -options.fillRateCmPerSec * dtSeconds
    : options.drainRateCmPerSec * dtSeconds;
  const next = currentDistanceCm + delta;
  const minDistance = Math.max(2.0, config.pumpOffDistanceCm - 3.5);
  const maxDistance = Math.min(effectiveHeight - 1.5, config.pumpOnDistanceCm + 5.5);
  return Number(Math.max(minDistance, Math.min(maxDistance, next)).toFixed(2));
}

export function validateEsp32Config(config: Esp32Config): ConfigValidationResult {
  const errors: Record<string, string> = {};
  const warnings: string[] = [];

  const pinEntries: Array<{ key: keyof Esp32Config; label: string; value: number }> = [
    { key: "trigPin", label: "TRIG_PIN", value: config.trigPin },
    { key: "echoPin", label: "ECHO_PIN", value: config.echoPin },
    { key: "relayPin", label: "RELAY_PIN", value: config.relayPin },
  ];

  for (const pin of pinEntries) {
    if (!Number.isInteger(pin.value) || pin.value < 0 || pin.value > 39) {
      errors[pin.key] = `${pin.label} harus bilangan bulat GPIO 0–39.`;
    }
  }

  if (config.trigPin === config.echoPin) {
    errors.echoPin = "ECHO_PIN tidak boleh sama dengan TRIG_PIN.";
  }
  if (config.relayPin === config.trigPin || config.relayPin === config.echoPin) {
    errors.relayPin = "RELAY_PIN tidak boleh bentrok dengan pin sensor.";
  }

  // ESP32 GPIO 34-39 bersifat input-only
  const outputPins = [
    { label: "TRIG_PIN", value: config.trigPin },
    { label: "RELAY_PIN", value: config.relayPin },
  ];
  for (const p of outputPins) {
    if (p.value >= 34 && p.value <= 39) {
      warnings.push(
        `GPIO ${p.value} (${p.label}) pada ESP32 hanya mendukung INPUT. Gunakan GPIO lain untuk output.`
      );
    }
  }

  if (
    !Number.isFinite(config.pumpOffDistanceCm) ||
    config.pumpOffDistanceCm < 2 ||
    config.pumpOffDistanceCm > 399
  ) {
    errors.pumpOffDistanceCm = "PUMP_OFF_DISTANCE_CM harus antara 2–399 cm.";
  }

  if (
    !Number.isFinite(config.pumpOnDistanceCm) ||
    config.pumpOnDistanceCm < 3 ||
    config.pumpOnDistanceCm > 400
  ) {
    errors.pumpOnDistanceCm = "PUMP_ON_DISTANCE_CM harus antara 3–400 cm.";
  }

  if (
    Number.isFinite(config.pumpOffDistanceCm) &&
    Number.isFinite(config.pumpOnDistanceCm) &&
    config.pumpOffDistanceCm >= config.pumpOnDistanceCm
  ) {
    errors.pumpOffDistanceCm =
      "PUMP_OFF_DISTANCE_CM wajib lebih kecil dari PUMP_ON_DISTANCE_CM (jarak lebih kecil = air lebih tinggi).";
  }

  if (
    !Number.isInteger(config.echoTimeoutUs) ||
    config.echoTimeoutUs < 5000 ||
    config.echoTimeoutUs > 100000
  ) {
    errors.echoTimeoutUs = "ECHO_TIMEOUT_US harus antara 5.000–100.000 µs.";
  }

  if (
    !Number.isInteger(config.sampleIntervalMs) ||
    config.sampleIntervalMs < 100 ||
    config.sampleIntervalMs > 10000
  ) {
    errors.sampleIntervalMs = "SAMPLE_INTERVAL_MS harus antara 100–10.000 ms.";
  }

  const maxDistFromTimeout = (config.echoTimeoutUs * 0.0343) / 2;
  if (
    Number.isFinite(config.pumpOnDistanceCm) &&
    maxDistFromTimeout < config.pumpOnDistanceCm
  ) {
    warnings.push(
      `ECHO_TIMEOUT_US (${config.echoTimeoutUs} µs) hanya menjangkau ±${maxDistFromTimeout.toFixed(0)} cm, di bawah batas PUMP_ON (${config.pumpOnDistanceCm} cm).`
    );
  }

  if (config.pumpOnDistanceCm - config.pumpOffDistanceCm < 2) {
    warnings.push(
      "Rentang hysteresis terlalu sempit (< 2 cm) — pompa berisiko sering ON/OFF (chattering)."
    );
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
  };
}

export function formatTimeId(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("id-ID", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatDistanceLabel(
  distanceCm: number,
  status: SensorStatus
): string {
  if (status === "TIMEOUT") return "TIMEOUT";
  return `${distanceCm.toFixed(1)} cm`;
}
