import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ESP32 Water-Level Controller | Dashboard Monitor & Simulasi IoT",
  description:
    "Aplikasi web modern untuk memonitor, mensimulasikan logika hysteresis & fail-safe, serta menghasilkan firmware C++ Automatic Water-Level Controller (ESP32 DevKit V1 + HC-SR04 + Relay Active-High).",
};

export const viewport: Viewport = {
  themeColor: "#050a14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className="dark"
    >
      <body className="iot-canvas-bg font-sans antialiased text-slate-100 selection:bg-cyan-400/30">
        {children}
      </body>
    </html>
  );
}
