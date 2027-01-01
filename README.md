# ESP32 Water-Level Controller Dashboard

Aplikasi web modern **Industrial IoT Dark Mode** berbasis **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, dan **Recharts** untuk memonitor, mensimulasikan logika *hysteresis* & *fail-safe*, serta menghasilkan kode firmware C++ (`.ino`) untuk sistem **Automatic Water-Level Controller (ESP32 DevKit V1)**.

Seluruh fitur simulasi berjalan **100% di sisi klien (client-side)** tanpa kewajiban database atau environment variable rahasia — siap langsung di-deploy ke **Vercel**.

---

## Fitur Utama

- **Visualisasi Tangki Air Interaktif (Hero SVG)**: Animasi gelombang air real-time mengikuti jarak sensor (`cm`), pulsa sonar HC-SR04, penanda garis threshold (`PUMP_ON_DISTANCE_CM` & `PUMP_OFF_DISTANCE_CM`), animasi aliran pipa & pompa, serta indikator visual **Relay GPIO 23** (`HIGH / ON` atau `LOW / OFF`).
- **Mode Simulasi Interaktif**:
  - Toggle **Auto-Simulation** (fisika tangki otomatis: saat pompa ON air naik, saat pompa OFF air turun).
  - Slider manual jarak sensor (`0–400 cm`) dengan kontrol aksesibel.
  - Tombol uji cepat: `Trigger Air Rendah (≥ 20 cm)`, `Trigger Air Penuh (≤ 8 cm)`, `Simulasi Timeout (pulseIn = 0)`, dan `Out of Range (> 400 cm)`.
- **Mode Live ESP32 (Opsional)**: Pengaturan siap pakai untuk koneksi **HTTP JSON Polling**, **WebSocket**, dan preset **MQTT over WSS**.
- **Panel Konfigurasi & ESP32 Firmware Generator**: Ubah parameter pin, hysteresis, timeout, dan interval sampling dengan validasi otomatis (`PUMP_OFF_DISTANCE_CM < PUMP_ON_DISTANCE_CM`), lengkap dengan tombol **Salin Kode** dan **Download `.ino`**.
- **KPI Cards, Grafik Real-Time & Event Log**: Pantau jarak sensor, level air (`%`), status pompa, status sensor, grafik `Recharts` real-time, serta riwayat kejadian otomatis (Pompa ON/OFF, Fail-safe aktif, sensor pulih).

---

## Logika Default Firmware ESP32

| Parameter | Nilai Default | Keterangan |
| --- | --- | --- |
| `TRIG_PIN` | `GPIO 5` | Output pemicu pulsa ultrasonik 10 µs |
| `ECHO_PIN` | `GPIO 18` | Input durasi gema (`pulseIn`) |
| `RELAY_PIN` | `GPIO 23` | Active-High (`HIGH` = Pompa ON, `LOW` = Pompa OFF) |
| `PUMP_ON_DISTANCE_CM` | `20.0 cm` | Pompa ON saat jarak ≥ 20 cm (air turun) |
| `PUMP_OFF_DISTANCE_CM` | `8.0 cm` | Pompa OFF saat jarak ≤ 8 cm (air penuh) |
| `ECHO_TIMEOUT_US` | `30000 µs` | Batas waktu tunggu gema sensor |
| `SAMPLE_INTERVAL_MS` | `500 ms` | Interval pembacaan & pembaruan kontrol |
| Fail-Safe | `< 0 cm` atau `> 400 cm` | Pompa otomatis dimatikan sampai pembacaan valid kembali |

---

## Skema Pinout & Catatan Keamanan Wiring

```text
HC-SR04 VCC   -> 5V (VIN ESP32)
HC-SR04 GND   -> GND
HC-SR04 TRIG  -> GPIO 5
HC-SR04 ECHO  -> Pembagi Tegangan (R1 1 kΩ ke ECHO, R2 2 kΩ ke GND) -> GPIO 18
Relay IN      -> GPIO 23 (Active-High)
```

> **Peringatan Penting:** Pin `ECHO` pada modul HC-SR04 standar mengeluarkan sinyal **5V**, sedangkan GPIO ESP32 hanya toleran terhadap **3.3V**. Wajib gunakan resistor pembagi tegangan (`1 kΩ` & `2 kΩ`) agar pin `GPIO 18` aman di ~3.33V, atau gunakan sensor versi 3.3V (**HC-SR04P**).

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

## Pemeriksaan Kualitas & Build

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Upload Firmware ke ESP32

Firmware mandiri dengan nilai default tersedia di [`firmware/esp32_water_level_controller.ino`](firmware/esp32_water_level_controller.ino). Buka file ini lewat Arduino IDE, pilih board **ESP32 Dev Module**, pilih port ESP32, lalu upload. Serial Monitor memakai baud rate `115200`.

Nilai default pin dan threshold sudah mengikuti konfigurasi dashboard. Untuk mengubahnya, edit konstanta di bagian atas file. Jika memakai versi Wi-Fi dari tab **Firmware Generator**, ganti `NAMA_WIFI_ANDA` dan `PASSWORD_WIFI_ANDA`, lalu arahkan panel Live dashboard ke `http://<IP-ESP32>/telemetry`.

### Menghubungkan Mode Live

1. Di dashboard, buka **Konfigurasi Parameter & ESP32 Firmware Generator → Firmware Generator (.ino)**, centang opsi Wi-Fi + Endpoint HTTP JSON, lalu unduh firmware.
2. Isi `WIFI_SSID` dan `WIFI_PASS` dengan jaringan 2.4 GHz yang sama dengan perangkat untuk membuka dashboard, kemudian upload ke ESP32.
3. Buka Serial Monitor pada `115200` baud dan catat alamat IP ESP32 yang tercetak setelah Wi-Fi tersambung.
4. Pastikan `http://<IP-ESP32>/telemetry` menampilkan JSON, lalu di dashboard pilih **Mode Live → HTTP JSON**, isi URL tersebut, dan klik **Hubungkan ke ESP32**.
5. Jika dashboard dibuka lewat HTTPS di Chrome, izinkan permintaan akses Local Network saat diminta. Dashboard dan ESP32 harus berada pada LAN yang sama.

**Wiring penting:** HC-SR04 `TRIG -> GPIO 5`, `ECHO -> GPIO 18` melalui pembagi tegangan 5 V ke 3.3 V, dan relay active-high `IN -> GPIO 23`.

## Deploy ke Vercel

1. Push repository ini ke GitHub.
2. Buka [vercel.com/new](https://vercel.com/new) lalu klik **Import Git Repository**.
3. Pilih repository `esp32-water-level-dashboard`.
4. Vercel otomatis mendeteksi preset **Next.js** — tidak perlu environment variable atau konfigurasi tambahan.
5. Klik **Deploy**.
