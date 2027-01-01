import { Esp32Config } from "./controller";

function formatFloatLiteral(value: number): string {
  return Number.isInteger(value) ? `${value}.0f` : `${value.toFixed(1)}f`;
}

export function generateEsp32Firmware(
  config: Esp32Config,
  options: { includeWifiJsonEndpoint?: boolean } = {}
): string {
  const onFloat = formatFloatLiteral(config.pumpOnDistanceCm);
  const offFloat = formatFloatLiteral(config.pumpOffDistanceCm);

  if (options.includeWifiJsonEndpoint) {
    return `/**
 * Automatic Water-Level Controller (ESP32 DevKit V1) + HTTP JSON Telemetry
 * Dihasilkan otomatis oleh ESP32 Water-Level Dashboard
 *
 * Catatan Wiring HC-SR04:
 * - TRIG -> GPIO ${config.trigPin}
 * - ECHO -> GPIO ${config.echoPin} (Gunakan pembagi tegangan 5V -> 3.3V!)
 * - RELAY -> GPIO ${config.relayPin} (Active-High)
 */

#include <WiFi.h>
#include <WebServer.h>

// ===== Konfigurasi Wi-Fi =====
const char* WIFI_SSID = "NAMA_WIFI_ANDA";
const char* WIFI_PASS = "PASSWORD_WIFI_ANDA";

// ===== Konfigurasi Pin ESP32 DevKit V1 =====
const uint8_t TRIG_PIN  = ${config.trigPin};
const uint8_t ECHO_PIN  = ${config.echoPin};
const uint8_t RELAY_PIN = ${config.relayPin}; // Active-High relay

// ===== Parameter Logika Hysteresis =====
const float PUMP_ON_DISTANCE_CM  = ${onFloat}; // Pompa ON saat jarak >= ${config.pumpOnDistanceCm.toFixed(1)} cm (air turun)
const float PUMP_OFF_DISTANCE_CM = ${offFloat}; // Pompa OFF saat jarak <= ${config.pumpOffDistanceCm.toFixed(1)} cm (air penuh)

// ===== Timing & Fail-Safe =====
const unsigned long ECHO_TIMEOUT_US    = ${config.echoTimeoutUs}UL;
const unsigned long SAMPLE_INTERVAL_MS = ${config.sampleIntervalMs}UL;
const float MIN_VALID_DISTANCE_CM      = 0.0f;
const float MAX_VALID_DISTANCE_CM      = 400.0f;

WebServer server(80);
bool pumpState = false;
float lastDistanceCm = 0.0f;
String sensorStatus = "NORMAL";
unsigned long lastSampleMs = 0;
unsigned long lastWifiReconnectMs = 0;
bool wasWifiConnected = false;

void setPump(bool active) {
  pumpState = active;
  digitalWrite(RELAY_PIN, active ? HIGH : LOW); // Active-High
}

float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long duration = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  if (duration == 0) {
    return -1.0f; // Timeout
  }
  return (duration * 0.0343f) / 2.0f;
}

void handleTelemetry() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  String json = "{";
  json += "\\"distanceCm\\":" + String(lastDistanceCm, 2) + ",";
  json += "\\"pumpOn\\":" + String(pumpState ? "true" : "false") + ",";
  json += "\\"status\\":\\"" + sensorStatus + "\\",";
  json += "\\"uptimeMs\\":" + String(millis());
  json += "}";
  server.send(200, "application/json", json);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RELAY_PIN, OUTPUT);
  setPump(false);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  lastWifiReconnectMs = millis();
  Serial.println("Menghubungkan ke Wi-Fi; kontrol sensor tetap berjalan.");

  server.on("/telemetry", HTTP_GET, handleTelemetry);
  server.begin();
}

void loop() {
  const unsigned long now = millis();
  const bool wifiConnected = WiFi.status() == WL_CONNECTED;
  if (wifiConnected && !wasWifiConnected) {
    Serial.print("IP ESP32: ");
    Serial.println(WiFi.localIP());
  } else if (!wifiConnected && wasWifiConnected) {
    Serial.println("Wi-Fi terputus; kontrol tetap berjalan.");
  }
  if (!wifiConnected && now - lastWifiReconnectMs >= 10000UL) {
    WiFi.reconnect();
    lastWifiReconnectMs = now;
  }
  wasWifiConnected = wifiConnected;

  server.handleClient();

  if (now - lastSampleMs >= SAMPLE_INTERVAL_MS) {
    lastSampleMs = now;
    lastDistanceCm = readDistanceCm();

    if (lastDistanceCm < MIN_VALID_DISTANCE_CM) {
      sensorStatus = "TIMEOUT";
      setPump(false); // Fail-safe
    } else if (lastDistanceCm > MAX_VALID_DISTANCE_CM) {
      sensorStatus = "OUT_OF_RANGE";
      setPump(false); // Fail-safe
    } else {
      sensorStatus = "NORMAL";
      if (lastDistanceCm >= PUMP_ON_DISTANCE_CM) {
        setPump(true);
      } else if (lastDistanceCm <= PUMP_OFF_DISTANCE_CM) {
        setPump(false);
      }
    }

    Serial.printf("Jarak: %.1f cm | Status: %s | Pompa: %s\\n",
                  lastDistanceCm, sensorStatus.c_str(), pumpState ? "ON" : "OFF");
  }
}
`;
  }

  return `/**
 * Automatic Water-Level Controller (ESP32 DevKit V1)
 * Dihasilkan otomatis oleh ESP32 Water-Level Dashboard
 *
 * Catatan Wiring HC-SR04:
 * - TRIG  -> GPIO ${config.trigPin}
 * - ECHO  -> GPIO ${config.echoPin} (Gunakan pembagi tegangan 5V -> 3.3V!)
 * - RELAY -> GPIO ${config.relayPin} (Active-High)
 */

// ===== Konfigurasi Pin ESP32 DevKit V1 =====
const uint8_t TRIG_PIN  = ${config.trigPin};
const uint8_t ECHO_PIN  = ${config.echoPin};
const uint8_t RELAY_PIN = ${config.relayPin}; // Active-High relay

// ===== Parameter Logika Hysteresis =====
const float PUMP_ON_DISTANCE_CM  = ${onFloat}; // Pompa ON saat jarak >= ${config.pumpOnDistanceCm.toFixed(1)} cm (air turun)
const float PUMP_OFF_DISTANCE_CM = ${offFloat}; // Pompa OFF saat jarak <= ${config.pumpOffDistanceCm.toFixed(1)} cm (air penuh)

// ===== Timing & Fail-Safe =====
const unsigned long ECHO_TIMEOUT_US    = ${config.echoTimeoutUs}UL;
const unsigned long SAMPLE_INTERVAL_MS = ${config.sampleIntervalMs}UL;
const float MIN_VALID_DISTANCE_CM      = 0.0f;
const float MAX_VALID_DISTANCE_CM      = 400.0f;

bool pumpState = false;
unsigned long lastSampleMs = 0;

void setPump(bool active) {
  pumpState = active;
  digitalWrite(RELAY_PIN, active ? HIGH : LOW); // Active-High
}

float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  unsigned long duration = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  if (duration == 0) {
    return -1.0f; // Timeout
  }
  return (duration * 0.0343f) / 2.0f;
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RELAY_PIN, OUTPUT);

  // Kondisi awal aman: pompa mati
  setPump(false);
  Serial.println("ESP32 Water-Level Controller Siap.");
}

void loop() {
  unsigned long now = millis();
  if (now - lastSampleMs < SAMPLE_INTERVAL_MS) {
    return;
  }
  lastSampleMs = now;

  float distanceCm = readDistanceCm();

  // Fail-safe jika timeout (< 0 cm) atau out of range (> 400 cm)
  if (distanceCm < MIN_VALID_DISTANCE_CM || distanceCm > MAX_VALID_DISTANCE_CM) {
    setPump(false);
    Serial.printf("[FAIL-SAFE] Pembacaan tidak valid: %.1f cm -> Pompa OFF\\n", distanceCm);
    return;
  }

  // Logika Hysteresis (jarak besar = air rendah, jarak kecil = air penuh)
  if (distanceCm >= PUMP_ON_DISTANCE_CM && !pumpState) {
    setPump(true);
    Serial.printf("[AUTO] Air rendah (%.1f cm >= %.1f cm) -> Pompa ON\\n",
                  distanceCm, PUMP_ON_DISTANCE_CM);
  } else if (distanceCm <= PUMP_OFF_DISTANCE_CM && pumpState) {
    setPump(false);
    Serial.printf("[AUTO] Air penuh (%.1f cm <= %.1f cm) -> Pompa OFF\\n",
                  distanceCm, PUMP_OFF_DISTANCE_CM);
  }

  Serial.printf("Jarak: %.1f cm | Pompa: %s (GPIO %d = %s)\\n",
                distanceCm,
                pumpState ? "ON" : "OFF",
                RELAY_PIN,
                pumpState ? "HIGH" : "LOW");
}
`;
}
