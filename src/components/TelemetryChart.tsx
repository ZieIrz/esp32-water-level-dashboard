"use client";

import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
} from "recharts";
import { LineChart as LineChartIcon } from "lucide-react";
import { Esp32Config, TelemetryPoint } from "@/lib/controller";

interface TelemetryChartProps {
  data: TelemetryPoint[];
  config: Esp32Config;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: TelemetryPoint;
  }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const isError = point.sensorStatus !== "NORMAL";

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-950/95 px-3 py-2.5 shadow-xl backdrop-blur">
      <p className="tabular-nums-mono text-[11px] font-medium text-slate-400">
        {label}
      </p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-cyan-300">Jarak Sensor:</span>
          <span className="tabular-nums-mono font-semibold text-slate-100">
            {point.sensorStatus === "TIMEOUT"
              ? "TIMEOUT"
              : `${point.rawDistanceCm.toFixed(1)} cm`}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-300">Status Pompa:</span>
          <span
            className={`tabular-nums-mono font-semibold ${
              point.pumpOn ? "text-emerald-300" : "text-slate-400"
            }`}
          >
            {point.pumpOn ? "ON (HIGH)" : "OFF (LOW)"}
          </span>
        </div>
        {isError && (
          <p className="pt-0.5 text-[10px] font-medium text-amber-300">
            Fail-safe aktif ({point.sensorStatus})
          </p>
        )}
      </div>
    </div>
  );
}

export function TelemetryChart({ data, config }: TelemetryChartProps) {
  const maxDistance = data.reduce((acc, item) => {
    if (item.distanceCm === null) return acc;
    return Math.max(acc, item.distanceCm);
  }, config.pumpOnDistanceCm + 8);

  const yDomainMax = Math.max(
    config.pumpOnDistanceCm + 10,
    Math.ceil(maxDistance / 5) * 5
  );

  return (
    <section
      aria-labelledby="telemetry-chart-heading"
      className="glass-panel rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
            <LineChartIcon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="telemetry-chart-heading"
              className="text-sm font-semibold text-slate-100"
            >
              Grafik Real-Time Jarak &amp; Status Pompa
            </h2>
            <p className="text-xs text-slate-400">
              Pembaruan setiap{" "}
              <span className="tabular-nums-mono text-slate-300">
                {config.sampleIntervalMs} ms
              </span>{" "}
              (riwayat {data.length} sampel terakhir)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
            Jarak (cm)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            Pompa ON/OFF
          </span>
        </div>
      </div>

      <div className="mt-4 h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 12, right: 12, left: -10, bottom: 4 }}
          >
            <defs>
              <linearGradient id="pumpAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="rgba(148, 163, 184, 0.1)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="timeLabel"
              stroke="#64748b"
              tick={{ fill: "#94a3b8", fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: "rgba(148,163,184,0.2)" }}
              minTickGap={28}
            />
            <YAxis
              yAxisId="dist"
              domain={[0, yDomainMax]}
              stroke="#64748b"
              tick={{ fill: "#94a3b8", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              unit=" cm"
            />
            <YAxis
              yAxisId="pump"
              orientation="right"
              domain={[0, 1.35]}
              ticks={[0, 1]}
              tickFormatter={(v) => (v === 1 ? "ON" : "OFF")}
              stroke="#34d399"
              tick={{ fill: "#6ee7b7", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Tooltip content={<ChartTooltip />} />

            {/* Threshold Reference Lines */}
            <ReferenceLine
              yAxisId="dist"
              y={config.pumpOnDistanceCm}
              stroke="#f59e0b"
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{
                value: `ON ≥ ${config.pumpOnDistanceCm}`,
                position: "insideTopRight",
                fill: "#fbbf24",
                fontSize: 10,
              }}
            />
            <ReferenceLine
              yAxisId="dist"
              y={config.pumpOffDistanceCm}
              stroke="#34d399"
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{
                value: `OFF ≤ ${config.pumpOffDistanceCm}`,
                position: "insideBottomRight",
                fill: "#34d399",
                fontSize: 10,
              }}
            />

            {/* Pump State Step Area */}
            <Area
              yAxisId="pump"
              type="stepAfter"
              dataKey="pumpOnNumeric"
              stroke="#10b981"
              strokeWidth={1.75}
              fill="url(#pumpAreaFill)"
              isAnimationActive={false}
              name="Status Pompa"
            />

            {/* Distance Line */}
            <Line
              yAxisId="dist"
              type="monotone"
              dataKey="distanceCm"
              stroke="#22d3ee"
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 5,
                fill: "#22d3ee",
                stroke: "#020617",
                strokeWidth: 2,
              }}
              connectNulls={false}
              isAnimationActive={false}
              name="Jarak Sensor"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
