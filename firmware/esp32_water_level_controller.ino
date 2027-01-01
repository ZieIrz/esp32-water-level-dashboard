/**
 * Automatic Water-Level Controller
 * Board: ESP32 DevKit V1
 * Sensor: HC-SR04 (ECHO harus diturunkan ke 3.3 V dengan pembagi tegangan)
 * Relay: Active-High
 */

const uint8_t TRIG_PIN = 5;
const uint8_t ECHO_PIN = 18;
const uint8_t RELAY_PIN = 23;

const float PUMP_ON_DISTANCE_CM = 20.0f;
const float PUMP_OFF_DISTANCE_CM = 8.0f;
const unsigned long ECHO_TIMEOUT_US = 30000UL;
const unsigned long SAMPLE_INTERVAL_MS = 500UL;
const float MIN_VALID_DISTANCE_CM = 0.0f;
const float MAX_VALID_DISTANCE_CM = 400.0f;

bool pumpState = false;
unsigned long lastSampleMs = 0;

void setPump(bool active) {
  pumpState = active;
  digitalWrite(RELAY_PIN, active ? HIGH : LOW);
}

float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  const unsigned long duration = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  if (duration == 0) {
    return -1.0f;
  }
  return (duration * 0.0343f) / 2.0f;
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RELAY_PIN, OUTPUT);
  setPump(false);
  Serial.println("ESP32 Water-Level Controller siap.");
}

void loop() {
  const unsigned long now = millis();
  if (now - lastSampleMs < SAMPLE_INTERVAL_MS) {
    return;
  }
  lastSampleMs = now;

  const float distanceCm = readDistanceCm();
  if (distanceCm < MIN_VALID_DISTANCE_CM || distanceCm > MAX_VALID_DISTANCE_CM) {
    setPump(false);
    Serial.printf("[FAIL-SAFE] Pembacaan tidak valid: %.1f cm -> Pompa OFF\n", distanceCm);
    return;
  }

  if (distanceCm >= PUMP_ON_DISTANCE_CM && !pumpState) {
    setPump(true);
    Serial.printf("[AUTO] Air rendah (%.1f cm >= %.1f cm) -> Pompa ON\n",
                  distanceCm, PUMP_ON_DISTANCE_CM);
  } else if (distanceCm <= PUMP_OFF_DISTANCE_CM && pumpState) {
    setPump(false);
    Serial.printf("[AUTO] Air penuh (%.1f cm <= %.1f cm) -> Pompa OFF\n",
                  distanceCm, PUMP_OFF_DISTANCE_CM);
  }

  Serial.printf("Jarak: %.1f cm | Pompa: %s (GPIO %u = %s)\n",
                distanceCm,
                pumpState ? "ON" : "OFF",
                RELAY_PIN,
                pumpState ? "HIGH" : "LOW");
}
