"use client";

import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Droplets, Gauge, Waves, Zap } from "lucide-react";
import { ControllerState, Esp32Config } from "@/lib/controller";

interface TankVisualizerProps {
  state: ControllerState;
  config: Esp32Config;
  effectiveTankHeightCm: number;
  autoSimulation: boolean;
  visualMotionPaused: boolean;
}

const TANK_X = 185;
const TANK_Y = 92;
const TANK_W = 240;
const TANK_H = 260;
const SENSOR_FACE_Y = TANK_Y + 4;

export function TankVisualizer({
  state,
  config,
  effectiveTankHeightCm,
  autoSimulation,
  visualMotionPaused,
}: TankVisualizerProps) {
  const { distanceCm, pumpOn, sensorStatus, waterLevelPct, failSafeActive } =
    state;

  const isTimeout = sensorStatus === "TIMEOUT";
  const isOutOfRange = sensorStatus === "OUT_OF_RANGE";
  const belowTankFloor =
    sensorStatus === "NORMAL" && distanceCm > effectiveTankHeightCm;

  const clampedDistance =
    sensorStatus !== "NORMAL"
      ? Math.min(effectiveTankHeightCm * 0.65, effectiveTankHeightCm)
      : Math.max(0, Math.min(effectiveTankHeightCm, distanceCm));

  const distanceToY = (cm: number) => {
    const ratio = Math.max(0, Math.min(1, cm / effectiveTankHeightCm));
    return TANK_Y + ratio * TANK_H;
  };

  const waterSurfaceY = belowTankFloor
    ? TANK_Y + TANK_H
    : distanceToY(clampedDistance);

  const pumpOffY = distanceToY(config.pumpOffDistanceCm);
  const pumpOnY = distanceToY(config.pumpOnDistanceCm);

  const sonarTravelPx = Math.max(
    18,
    Math.min(
      TANK_H - 12,
      isOutOfRange ? TANK_H - 4 : waterSurfaceY - (SENSOR_FACE_Y + 14)
    )
  );

  // Ruler ticks (5 intervals)
  const tickCount = 5;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const val = (effectiveTankHeightCm / tickCount) * i;
    return { val, y: distanceToY(val) };
  });

  const wavePath =
    "M0,10 Q30,0 60,10 T120,10 T180,10 T240,10 T300,10 T360,10 T420,10 T480,10 L480,320 L0,320 Z";
  const wavePathAlt =
    "M0,12 Q40,2 80,12 T160,12 T240,12 T320,12 T400,12 T480,12 L480,320 L0,320 Z";

  const showDrainFlow =
    autoSimulation && !pumpOn && sensorStatus === "NORMAL" && !belowTankFloor;

  const badgeTone = isTimeout
    ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
    : isOutOfRange
      ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
      : pumpOn
        ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
        : "border-cyan-400/35 bg-cyan-500/10 text-cyan-200";

  return (
    <section
      aria-labelledby="tank-hero-heading"
      className={`glass-panel relative overflow-hidden rounded-2xl p-4 sm:p-6 ${
        visualMotionPaused ? "animations-paused" : ""
      }`}
    >
      {/* Ambient top glow */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-32 opacity-40 blur-2xl transition-colors duration-500 ${
          isTimeout
            ? "bg-amber-500/20"
            : isOutOfRange
              ? "bg-rose-500/20"
              : pumpOn
                ? "bg-emerald-500/20"
                : "bg-cyan-500/15"
        }`}
        aria-hidden="true"
      />

      {/* Header row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Waves className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <h2
              id="tank-hero-heading"
              className="text-sm font-semibold text-slate-100 sm:text-base"
            >
              Visualisasi Tangki Air &amp; Relay Real-Time
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Sensor HC-SR04 mengukur jarak permukaan dari atas tangki — makin
            besar nilai cm, makin rendah air.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 tabular-nums-mono text-xs font-medium ${badgeTone}`}
          >
            {failSafeActive ? (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : pumpOn ? (
              <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {isTimeout
                ? "FAIL-SAFE: TIMEOUT"
                : isOutOfRange
                  ? "FAIL-SAFE: OUT OF RANGE"
                  : pumpOn
                    ? "MENGISI AIR"
                    : "STANDBY / TERKONTROL"}
            </span>
          </span>
        </div>
      </div>

      {/* Main Interactive SVG */}
      <div className="relative z-10 mt-4 flex justify-center overflow-x-auto">
        <svg
          viewBox="0 0 680 400"
          className="h-auto w-full max-w-[740px] select-none"
          role="img"
          aria-label={`Visualisasi tangki air. Jarak sensor ${
            isTimeout ? "timeout" : `${distanceCm.toFixed(1)} sentimeter`
          }, level air ${
            waterLevelPct === null ? "tidak valid" : `${waterLevelPct.toFixed(0)} persen`
          }, pompa ${pumpOn ? "menyala" : "mati"}.`}
        >
          <defs>
            {/* Water Fill Gradient */}
            <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.92" />
              <stop offset="35%" stopColor="#0284c7" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.96" />
            </linearGradient>

            <linearGradient id="waterGradAlt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0.35" />
            </linearGradient>

            <linearGradient id="waterDimGrad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isOutOfRange ? "#f43f5e" : "#f59e0b"}
                stopOpacity="0.28"
              />
              <stop offset="100%" stopColor="#1e293b" stopOpacity="0.4" />
            </linearGradient>

            <linearGradient id="tankShellGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e293b" stopOpacity="0.9" />
              <stop offset="15%" stopColor="#0f172a" stopOpacity="0.65" />
              <stop offset="85%" stopColor="#0f172a" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#1e293b" stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id="glassReflect" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.14" />
              <stop offset="18%" stopColor="#e2e8f0" stopOpacity="0.02" />
              <stop offset="88%" stopColor="#e2e8f0" stopOpacity="0.0" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.08" />
            </linearGradient>

            <pattern
              id="hazardStripe"
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="14"
                stroke={isOutOfRange ? "#f43f5e" : "#f59e0b"}
                strokeOpacity="0.18"
                strokeWidth="6"
              />
            </pattern>

            <clipPath id="tankClip">
              <rect
                x={TANK_X + 3}
                y={TANK_Y + 3}
                width={TANK_W - 6}
                height={TANK_H - 6}
                rx="10"
              />
            </clipPath>

            <filter id="cyanGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="emeraldGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ground / Base Pedestal */}
          <rect
            x="160"
            y={TANK_Y + TANK_H + 6}
            width="290"
            height="12"
            rx="6"
            fill="#1e293b"
            stroke="#334155"
            strokeWidth="1"
          />
          <rect
            x="175"
            y={TANK_Y + TANK_H + 18}
            width="26"
            height="14"
            rx="3"
            fill="#0f172a"
            stroke="#334155"
          />
          <rect
            x="409"
            y={TANK_Y + TANK_H + 18}
            width="26"
            height="14"
            rx="3"
            fill="#0f172a"
            stroke="#334155"
          />

          {/* ===== INLET PIPE & WATER PUMP (LEFT SIDE) ===== */}
          <g aria-label="Pipa masuk dan pompa air">
            {/* Outer Pipe */}
            <path
              d="M 55 320 L 55 126 Q 55 108 73 108 L 185 108"
              fill="none"
              stroke="#334155"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Inner Pipe */}
            <path
              d="M 55 320 L 55 126 Q 55 108 73 108 L 185 108"
              fill="none"
              stroke="#0b1221"
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Flowing Water Stream inside inlet pipe */}
            {pumpOn && (
              <path
                d="M 55 320 L 55 126 Q 55 108 73 108 L 185 108"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="5"
                strokeDasharray="10 8"
                strokeLinecap="round"
                className="anim-pipe-flow"
                filter="url(#cyanGlow)"
              />
            )}

            {/* Pipe nozzle entering tank */}
            <rect
              x="177"
              y="98"
              width="16"
              height="20"
              rx="3"
              fill="#1e293b"
              stroke="#475569"
              strokeWidth="1.2"
            />

            {/* Pump Housing Unit */}
            <g transform="translate(55, 290)">
              <rect
                x="-36"
                y="24"
                width="72"
                height="48"
                rx="10"
                fill="#0f172a"
                stroke={pumpOn ? "#10b981" : "#475569"}
                strokeWidth="2"
              />
              {/* Status Halo */}
              {pumpOn && (
                <circle
                  cx="0"
                  cy="48"
                  r="17"
                  fill="#10b981"
                  fillOpacity="0.14"
                />
              )}
              <circle
                cx="0"
                cy="48"
                r="14"
                fill="#1e293b"
                stroke={pumpOn ? "#34d399" : "#64748b"}
                strokeWidth="1.5"
              />
              {/* Spinning Impeller */}
              <g
                className={pumpOn ? "anim-impeller" : ""}
                style={{ transformOrigin: "0px 48px" }}
              >
                <line
                  x1="0"
                  y1="37"
                  x2="0"
                  y2="59"
                  stroke={pumpOn ? "#34d399" : "#64748b"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <line
                  x1="-11"
                  y1="48"
                  x2="11"
                  y2="48"
                  stroke={pumpOn ? "#34d399" : "#64748b"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle
                  cx="0"
                  cy="48"
                  r="3.2"
                  fill={pumpOn ? "#a7f3d0" : "#94a3b8"}
                />
              </g>

              {/* Pump Label */}
              <text
                x="0"
                y="88"
                textAnchor="middle"
                className="fill-slate-300 text-[10px] font-semibold tracking-wider"
              >
                POMPA AIR
              </text>
              <text
                x="0"
                y="102"
                textAnchor="middle"
                className={`font-mono text-[10px] font-bold ${
                  pumpOn ? "fill-emerald-300" : "fill-slate-500"
                }`}
              >
                {pumpOn ? "AKTIF (ON)" : "MATI (OFF)"}
              </text>
            </g>
          </g>

          {/* ===== OUTLET DRAIN PIPE (RIGHT BOTTOM) ===== */}
          <g>
            <path
              d={`M ${TANK_X + TANK_W - 2} 326 L 486 326 Q 502 326 502 342 L 502 365`}
              fill="none"
              stroke="#334155"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d={`M ${TANK_X + TANK_W - 2} 326 L 486 326 Q 502 326 502 342 L 502 365`}
              fill="none"
              stroke="#0b1221"
              strokeWidth="8"
              strokeLinecap="round"
            />
            {showDrainFlow && (
              <path
                d={`M ${TANK_X + TANK_W - 2} 326 L 486 326 Q 502 326 502 342 L 502 365`}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.65"
                strokeWidth="3.5"
                strokeDasharray="6 7"
                className="anim-pipe-drain"
              />
            )}
            <text
              x="516"
              y="356"
              className="fill-slate-500 font-mono text-[9.5px]"
            >
              OUTLET
            </text>
          </g>

          {/* ===== TANK OUTER SHELL ===== */}
          <rect
            x={TANK_X}
            y={TANK_Y}
            width={TANK_W}
            height={TANK_H}
            rx="12"
            fill="url(#tankShellGrad)"
            stroke="#475569"
            strokeWidth="2.5"
          />

          {/* Tank Interior Clipped Contents */}
          <g clipPath="url(#tankClip)">
            {/* Subtle background depth grid inside tank */}
            <rect
              x={TANK_X}
              y={TANK_Y}
              width={TANK_W}
              height={TANK_H}
              fill="#07101f"
            />
            {ticks.map((t) => (
              <line
                key={`grid-${t.val}`}
                x1={TANK_X + 6}
                y1={t.y}
                x2={TANK_X + TANK_W - 6}
                y2={t.y}
                stroke="#1e293b"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            ))}

            {/* Animated Pouring Waterfall inside tank when Pump ON */}
            {pumpOn && (
              <g>
                <path
                  d={`M 192 108 Q 208 108 208 124 L 208 ${Math.max(126, waterSurfaceY + 8)}`}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="7"
                  strokeOpacity="0.4"
                  strokeLinecap="round"
                />
                <path
                  d={`M 192 108 Q 208 108 208 124 L 208 ${Math.max(126, waterSurfaceY + 8)}`}
                  fill="none"
                  stroke="#bae6fd"
                  strokeWidth="3"
                  strokeDasharray="8 6"
                  className="anim-pipe-flow"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Animated Water Column */}
            <motion.g
              initial={false}
              animate={{ y: waterSurfaceY - 10 }}
              transition={{ type: "spring", stiffness: 65, damping: 18, mass: 0.9 }}
            >
              {/* Secondary wave layer */}
              <g transform={`translate(${TANK_X}, 0)`}>
                <path
                  d={wavePathAlt}
                  fill={failSafeActive ? "url(#waterDimGrad)" : "url(#waterGradAlt)"}
                  className="anim-wave-slow"
                />
              </g>
              {/* Primary wave layer */}
              <g transform={`translate(${TANK_X}, 0)`}>
                <path
                  d={wavePath}
                  fill={failSafeActive ? "url(#waterDimGrad)" : "url(#waterGrad)"}
                  className="anim-wave"
                />
              </g>

              {/* Glowing surface line */}
              {!failSafeActive && !belowTankFloor && (
                <line
                  x1={TANK_X}
                  y1={10}
                  x2={TANK_X + TANK_W}
                  y2={10}
                  stroke="#7dd3fc"
                  strokeWidth="2"
                  strokeOpacity="0.85"
                />
              )}

              {/* Rising micro-bubbles when pumping */}
              {pumpOn && (
                <g fill="#bae6fd" fillOpacity="0.55">
                  <circle cx={TANK_X + 26} cy="22" r="2.5" />
                  <circle cx={TANK_X + 35} cy="40" r="1.8" />
                  <circle cx={TANK_X + 22} cy="56" r="2.2" />
                  <circle cx={TANK_X + 145} cy="34" r="1.6" />
                  <circle cx={TANK_X + 188} cy="50" r="2.0" />
                </g>
              )}
            </motion.g>

            {/* Ultrasonic Sonar Waves */}
            <g
              style={
                {
                  "--sonar-travel": `${sonarTravelPx}px`,
                } as CSSProperties
              }
            >
              <path
                d={`M ${TANK_X + TANK_W / 2 - 22} ${SENSOR_FACE_Y + 14} Q ${TANK_X + TANK_W / 2} ${SENSOR_FACE_Y + 24} ${TANK_X + TANK_W / 2 + 22} ${SENSOR_FACE_Y + 14}`}
                fill="none"
                stroke={
                  isTimeout ? "#f59e0b" : isOutOfRange ? "#f43f5e" : "#22d3ee"
                }
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={isTimeout ? "4 4" : undefined}
                className="anim-sonar"
              />
              <path
                d={`M ${TANK_X + TANK_W / 2 - 22} ${SENSOR_FACE_Y + 14} Q ${TANK_X + TANK_W / 2} ${SENSOR_FACE_Y + 24} ${TANK_X + TANK_W / 2 + 22} ${SENSOR_FACE_Y + 14}`}
                fill="none"
                stroke={
                  isTimeout ? "#f59e0b" : isOutOfRange ? "#f43f5e" : "#38bdf8"
                }
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeDasharray={isTimeout ? "4 4" : undefined}
                className="anim-sonar-delay"
              />
            </g>

            {/* Vertical Distance Caliper Line */}
            {!isTimeout && (
              <g>
                <line
                  x1={TANK_X + TANK_W / 2}
                  y1={SENSOR_FACE_Y + 8}
                  x2={TANK_X + TANK_W / 2}
                  y2={isOutOfRange ? TANK_Y + TANK_H - 8 : Math.max(SENSOR_FACE_Y + 18, waterSurfaceY)}
                  stroke={isOutOfRange ? "#fb7185" : "#7dd3fc"}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  strokeOpacity="0.8"
                />
                <rect
                  x={TANK_X + TANK_W / 2 + 8}
                  y={Math.min(
                    TANK_Y + TANK_H - 30,
                    Math.max(SENSOR_FACE_Y + 20, (SENSOR_FACE_Y + waterSurfaceY) / 2 - 10)
                  )}
                  width="64"
                  height="20"
                  rx="5"
                  fill="#020617"
                  fillOpacity="0.82"
                  stroke={isOutOfRange ? "#f43f5e" : "#22d3ee"}
                  strokeOpacity="0.55"
                />
                <text
                  x={TANK_X + TANK_W / 2 + 40}
                  y={Math.min(
                    TANK_Y + TANK_H - 16,
                    Math.max(SENSOR_FACE_Y + 34, (SENSOR_FACE_Y + waterSurfaceY) / 2 + 4)
                  )}
                  textAnchor="middle"
                  className={`font-mono text-[10.5px] font-semibold ${
                    isOutOfRange ? "fill-rose-300" : "fill-cyan-200"
                  }`}
                >
                  {distanceCm.toFixed(1)} cm
                </text>
              </g>
            )}

            {/* Threshold Line: PUMP_OFF (Penuh) */}
            <g>
              <line
                x1={TANK_X + 4}
                y1={pumpOffY}
                x2={TANK_X + TANK_W - 4}
                y2={pumpOffY}
                stroke="#34d399"
                strokeWidth="1.75"
                strokeDasharray="6 4"
              />
              <rect
                x={TANK_X + 8}
                y={Math.max(TANK_Y + 6, pumpOffY - 19)}
                width="108"
                height="16"
                rx="4"
                fill="#022c22"
                fillOpacity="0.9"
                stroke="#10b981"
                strokeOpacity="0.55"
              />
              <text
                x={TANK_X + 14}
                y={Math.max(TANK_Y + 17, pumpOffY - 8)}
                className="fill-emerald-300 font-mono text-[9.5px] font-semibold"
              >
                OFF ≤ {config.pumpOffDistanceCm.toFixed(1)} cm
              </text>
            </g>

            {/* Threshold Line: PUMP_ON (Rendah) */}
            <g>
              <line
                x1={TANK_X + 4}
                y1={pumpOnY}
                x2={TANK_X + TANK_W - 4}
                y2={pumpOnY}
                stroke="#f59e0b"
                strokeWidth="1.75"
                strokeDasharray="6 4"
              />
              <rect
                x={TANK_X + 8}
                y={Math.min(TANK_Y + TANK_H - 22, pumpOnY + 4)}
                width="106"
                height="16"
                rx="4"
                fill="#451a03"
                fillOpacity="0.9"
                stroke="#f59e0b"
                strokeOpacity="0.55"
              />
              <text
                x={TANK_X + 14}
                y={Math.min(TANK_Y + TANK_H - 11, pumpOnY + 15)}
                className="fill-amber-300 font-mono text-[9.5px] font-semibold"
              >
                ON ≥ {config.pumpOnDistanceCm.toFixed(1)} cm
              </text>
            </g>

            {/* Caution Hatched Overlay for Fail-Safe or Beyond Tank Floor */}
            {failSafeActive && (
              <g>
                <rect
                  x={TANK_X}
                  y={TANK_Y}
                  width={TANK_W}
                  height={TANK_H}
                  fill="url(#hazardStripe)"
                />
                <rect
                  x={TANK_X + 26}
                  y={TANK_Y + TANK_H / 2 - 26}
                  width={TANK_W - 52}
                  height="52"
                  rx="10"
                  fill="#020617"
                  fillOpacity="0.9"
                  stroke={isOutOfRange ? "#f43f5e" : "#f59e0b"}
                  strokeWidth="1.5"
                />
                <text
                  x={TANK_X + TANK_W / 2}
                  y={TANK_Y + TANK_H / 2 - 5}
                  textAnchor="middle"
                  className={`font-mono text-xs font-bold ${
                    isOutOfRange ? "fill-rose-300" : "fill-amber-300"
                  }`}
                >
                  {isTimeout ? "SINYAL TIMEOUT" : "OUT OF RANGE"}
                </text>
                <text
                  x={TANK_X + TANK_W / 2}
                  y={TANK_Y + TANK_H / 2 + 13}
                  textAnchor="middle"
                  className="fill-slate-300 text-[10px]"
                >
                  {isTimeout
                    ? "pulseIn = 0 µs • Pompa OFF"
                    : `${distanceCm.toFixed(1)} cm > 400 cm • Pompa OFF`}
                </text>
              </g>
            )}

            {belowTankFloor && (
              <g>
                <rect
                  x={TANK_X + 24}
                  y={TANK_Y + TANK_H - 42}
                  width={TANK_W - 48}
                  height="28"
                  rx="6"
                  fill="#020617"
                  fillOpacity="0.88"
                  stroke="#f59e0b"
                  strokeOpacity="0.6"
                />
                <text
                  x={TANK_X + TANK_W / 2}
                  y={TANK_Y + TANK_H - 24}
                  textAnchor="middle"
                  className="fill-amber-200 font-mono text-[10px] font-medium"
                >
                  Di bawah dasar ({distanceCm.toFixed(0)} cm)
                </text>
              </g>
            )}

            {/* Glass reflection overlay */}
            <rect
              x={TANK_X}
              y={TANK_Y}
              width={TANK_W}
              height={TANK_H}
              fill="url(#glassReflect)"
              pointerEvents="none"
            />
          </g>

          {/* Scale Ruler on Left Outside of Tank */}
          <g aria-hidden="true">
            {ticks.map((t) => (
              <g key={`tick-${t.val}`}>
                <line
                  x1={TANK_X - 8}
                  y1={t.y}
                  x2={TANK_X - 1}
                  y2={t.y}
                  stroke="#64748b"
                  strokeWidth="1.2"
                />
                <text
                  x={TANK_X - 13}
                  y={t.y + 3}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[9.5px]"
                >
                  {t.val.toFixed(0)}
                </text>
              </g>
            ))}
            <text
              x={TANK_X - 13}
              y={TANK_Y - 12}
              textAnchor="end"
              className="fill-slate-500 font-mono text-[9px]"
            >
              cm
            </text>
          </g>

          {/* Center Water Percentage Watermark */}
          {!failSafeActive && waterLevelPct !== null && (
            <g pointerEvents="none">
              <text
                x={TANK_X + TANK_W / 2}
                y={TANK_Y + TANK_H - 20}
                textAnchor="middle"
                className="fill-white/90 font-mono text-2xl font-bold drop-shadow"
              >
                {waterLevelPct.toFixed(0)}%
              </text>
            </g>
          )}

          {/* ===== TOP HC-SR04 ULTRASONIC SENSOR MOUNT ===== */}
          <g transform={`translate(${TANK_X + TANK_W / 2 - 44}, 42)`}>
            {/* Mounting Bracket */}
            <rect
              x="28"
              y="34"
              width="32"
              height="16"
              rx="3"
              fill="#334155"
            />
            {/* PCB Body */}
            <rect
              x="0"
              y="4"
              width="88"
              height="36"
              rx="6"
              fill="#0c4a6e"
              stroke="#38bdf8"
              strokeWidth="1.5"
            />
            {/* Dual Ultrasonic Eyes */}
            <circle
              cx="22"
              cy="22"
              r="11"
              fill="#cbd5e1"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <circle cx="22" cy="22" r="6.5" fill="#1e293b" />
            <circle
              cx="66"
              cy="22"
              r="11"
              fill="#cbd5e1"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <circle cx="66" cy="22" r="6.5" fill="#1e293b" />
            {/* Center Crystal */}
            <rect x="40" y="16" width="8" height="12" rx="2" fill="#94a3b8" />
            {/* Label */}
            <text
              x="44"
              y="-6"
              textAnchor="middle"
              className="fill-cyan-200 font-mono text-[10.5px] font-semibold"
            >
              HC-SR04 ULTRASONIC
            </text>
            {/* TRIG / ECHO badges */}
            <text
              x="22"
              y="49"
              textAnchor="middle"
              className="fill-cyan-300 font-mono text-[8px] font-semibold"
            >
              TX
            </text>
            <text
              x="66"
              y="49"
              textAnchor="middle"
              className="fill-sky-300 font-mono text-[8px] font-semibold"
            >
              RX
            </text>
          </g>

          {/* ===== SIGNAL CABLES TO ESP32 & RELAY MODULE (RIGHT SIDE) ===== */}
          <g>
            {/* Sensor -> ESP32 wire */}
            <path
              d="M 349 62 L 478 62 Q 492 62 492 76 L 492 100"
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text
              x="414"
              y="54"
              textAnchor="middle"
              className="fill-slate-400 font-mono text-[9px]"
            >
              TRIG:{config.trigPin} / ECHO:{config.echoPin}
            </text>

            {/* ESP32 Controller Box */}
            <g transform="translate(468, 102)">
              <rect
                x="0"
                y="0"
                width="180"
                height="86"
                rx="12"
                fill="#0b1221"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <rect
                x="12"
                y="12"
                width="42"
                height="22"
                rx="4"
                fill="#1e293b"
                stroke="#475569"
              />
              <text
                x="33"
                y="26"
                textAnchor="middle"
                className="fill-cyan-300 font-mono text-[9px] font-bold"
              >
                ESP32
              </text>
              <text
                x="62"
                y="22"
                className="fill-slate-100 text-[11px] font-semibold"
              >
                DevKit V1
              </text>
              <text
                x="62"
                y="34"
                className="fill-slate-400 font-mono text-[9px]"
              >
                Loop {config.sampleIntervalMs} ms
              </text>

              <line
                x1="12"
                y1="46"
                x2="168"
                y2="46"
                stroke="#1e293b"
                strokeWidth="1"
              />

              {/* Logic Status Summary inside ESP32 card */}
              <text
                x="14"
                y="62"
                className="fill-slate-400 font-mono text-[9.5px]"
              >
                Hysteresis:
              </text>
              <text
                x="166"
                y="62"
                textAnchor="end"
                className="fill-cyan-200 font-mono text-[9.5px] font-semibold"
              >
                {config.pumpOffDistanceCm.toFixed(0)}–{config.pumpOnDistanceCm.toFixed(0)} cm
              </text>
              <text
                x="14"
                y="76"
                className="fill-slate-400 font-mono text-[9.5px]"
              >
                Status:
              </text>
              <text
                x="166"
                y="76"
                textAnchor="end"
                className={`font-mono text-[9.5px] font-semibold ${
                  isTimeout
                    ? "fill-amber-300"
                    : isOutOfRange
                      ? "fill-rose-300"
                      : "fill-emerald-300"
                }`}
              >
                {sensorStatus}
              </text>
            </g>

            {/* ESP32 -> Relay signal line */}
            <line
              x1="558"
              y1="188"
              x2="558"
              y2="218"
              stroke={pumpOn ? "#10b981" : "#475569"}
              strokeWidth="2.5"
              filter={pumpOn ? "url(#emeraldGlow)" : undefined}
            />
            <polygon
              points="553,213 563,213 558,220"
              fill={pumpOn ? "#34d399" : "#64748b"}
            />

            {/* ===== RELAY GPIO 23 MODULE CARD ===== */}
            <g transform="translate(468, 222)">
              <rect
                x="0"
                y="0"
                width="180"
                height="90"
                rx="12"
                fill={pumpOn ? "#052e22" : "#0b1221"}
                stroke={pumpOn ? "#10b981" : "#334155"}
                strokeWidth={pumpOn ? "2" : "1.5"}
              />
              {/* Power LED */}
              <circle
                cx="22"
                cy="22"
                r="6"
                fill={pumpOn ? "#10b981" : "#334155"}
                filter={pumpOn ? "url(#emeraldGlow)" : undefined}
              />
              <circle
                cx="22"
                cy="22"
                r="2.5"
                fill={pumpOn ? "#d1fae5" : "#64748b"}
              />
              <text
                x="36"
                y="21"
                className="fill-slate-100 text-[11px] font-semibold"
              >
                Relay GPIO {config.relayPin}
              </text>
              <text
                x="36"
                y="33"
                className="fill-slate-400 font-mono text-[9px]"
              >
                Active-High Module
              </text>

              {/* Relay Contact Switch Graphic */}
              <rect
                x="14"
                y="46"
                width="152"
                height="32"
                rx="7"
                fill="#020617"
                fillOpacity="0.7"
                stroke="#1e293b"
              />
              <circle cx="32" cy="62" r="3.5" fill="#94a3b8" />
              <circle
                cx="72"
                cy="62"
                r="3.5"
                fill={pumpOn ? "#34d399" : "#64748b"}
              />
              <line
                x1="34"
                y1="62"
                x2="70"
                y2={pumpOn ? "62" : "51"}
                stroke={pumpOn ? "#34d399" : "#f59e0b"}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <text
                x="122"
                y="66"
                textAnchor="middle"
                className={`font-mono text-[11px] font-bold ${
                  pumpOn ? "fill-emerald-300" : "fill-slate-400"
                }`}
              >
                {pumpOn ? "HIGH / ON" : "LOW / OFF"}
              </text>
            </g>

            {/* Control power wire from Relay back to Pump (subtle dashed bottom path) */}
            <path
              d="M 558 312 L 558 386 L 55 386 L 55 362"
              fill="none"
              stroke={pumpOn ? "#10b981" : "#334155"}
              strokeOpacity={pumpOn ? "0.75" : "0.45"}
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <text
              x="315"
              y="381"
              textAnchor="middle"
              className={`font-mono text-[9px] ${
                pumpOn ? "fill-emerald-300" : "fill-slate-500"
              }`}
            >
              {pumpOn ? "DAYA RELAY -> POMPA AKTIF" : "JALUR KONTROL RELAY (OPEN)"}
            </text>
          </g>
        </svg>
      </div>

      {/* Quick Legend Footer */}
      <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" aria-hidden="true" />
            Permukaan air &amp; sonar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-400" aria-hidden="true" />
            Batas OFF (≤ {config.pumpOffDistanceCm.toFixed(1)} cm)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-400" aria-hidden="true" />
            Batas ON (≥ {config.pumpOnDistanceCm.toFixed(1)} cm)
          </span>
        </div>
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
          <Zap className="h-3 w-3 text-emerald-400" aria-hidden="true" />
          GPIO {config.relayPin}: {pumpOn ? "HIGH" : "LOW"}
        </span>
      </div>
    </section>
  );
}
