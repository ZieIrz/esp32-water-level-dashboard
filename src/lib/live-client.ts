export interface LiveTelemetryPayload {
  distanceCm: number;
  pumpOn?: boolean;
  status?: string;
  uptimeMs?: number;
}

export interface LiveConnectionSettings {
  protocol: "HTTP_POLLING" | "WEBSOCKET" | "MQTT_WSS";
  httpEndpoint: string;
  wsEndpoint: string;
  mqttBrokerWss: string;
  mqttTopic: string;
  pollingIntervalMs: number;
}

export const DEFAULT_LIVE_SETTINGS: LiveConnectionSettings = {
  protocol: "HTTP_POLLING",
  httpEndpoint: "http://192.168.1.50/telemetry",
  wsEndpoint: "ws://192.168.1.50:81/ws",
  mqttBrokerWss: "wss://broker.hivemq.com:8884/mqtt",
  mqttTopic: "esp32/water-level/telemetry",
  pollingIntervalMs: 1000,
};

export function parseLivePayload(raw: unknown): LiveTelemetryPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const rawDistance =
    obj.distanceCm ?? obj.distance_cm ?? obj.distance ?? obj.dist;
  const distanceCm =
    typeof rawDistance === "number"
      ? rawDistance
      : typeof rawDistance === "string"
        ? Number(rawDistance)
        : NaN;

  if (!Number.isFinite(distanceCm)) {
    return null;
  }

  const rawPump = obj.pumpOn ?? obj.pump_on ?? obj.pump ?? obj.relay;
  const pumpOn =
    typeof rawPump === "boolean"
      ? rawPump
      : typeof rawPump === "number"
        ? rawPump === 1
        : typeof rawPump === "string"
          ? ["on", "true", "1", "high"].includes(rawPump.toLowerCase())
          : undefined;

  return {
    distanceCm,
    pumpOn,
    status: typeof obj.status === "string" ? obj.status : undefined,
    uptimeMs: typeof obj.uptimeMs === "number" ? obj.uptimeMs : undefined,
  };
}
