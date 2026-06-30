"use client";

import { motion } from "framer-motion";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
  ResponsiveContainer,
} from "recharts";
import type { ChartPoint } from "@/lib/simulation";
import { formatEUR, formatCompactEUR } from "@/lib/format";

const AZUR = "#1098f7";
const GOLD = "#f8d047";

function monthYear(date: string): string {
  const [y, m] = date.split("-");
  return `${m}/${y.slice(2)}`;
}

interface TooltipDatum {
  payload?: ChartPoint;
}
interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipDatum[];
  label?: string;
}

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0]?.payload;
  if (!p) return null;
  return (
    <div className="card px-3 py-2 text-xs">
      <p className="mb-1 font-medium text-foreground">{label}</p>
      {p.value != null && <p className="text-primary">Valeur : {formatEUR(p.value)}</p>}
      {p.p50 != null && p.band && (
        <>
          <p className="text-gold">Projection médiane : {formatEUR(p.p50)}</p>
          <p className="text-foreground-muted">
            Fourchette P10–P90 : {formatEUR(p.band[0])} – {formatEUR(p.band[1])}
          </p>
        </>
      )}
    </div>
  );
}

function Dot({ color }: { color: string }) {
  return <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />;
}

interface Props {
  data: ChartPoint[];
  boundaryDate: string;
}

export default function SimulationChart({ data, boundaryDate }: Props) {
  // Points de bout de courbe (marqueurs).
  const lastHist = [...data].reverse().find((p) => p.value != null);
  const lastProj = [...data].reverse().find((p) => p.p50 != null && p.band != null);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="card p-4 sm:p-5"
    >
      <div className="h-[360px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="histFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={AZUR} stopOpacity={0.34} />
                <stop offset="100%" stopColor={AZUR} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={GOLD} stopOpacity={0.22} />
                <stop offset="100%" stopColor={GOLD} stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke="#1b2740" strokeDasharray="0" vertical={false} />
            <XAxis dataKey="date" tickFormatter={monthYear} minTickGap={52} tick={{ fill: "#7e8fb5", fontSize: 11 }} stroke="#1b2740" />
            <YAxis tickFormatter={formatCompactEUR} width={64} tick={{ fill: "#7e8fb5", fontSize: 11 }} stroke="#1b2740" />
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Tooltip content={(props: any) => <ChartTooltip active={props.active} payload={props.payload} label={props.label} />} />

            <ReferenceLine x={boundaryDate} stroke="#3a4a6a" strokeDasharray="4 4" label={{ value: "fin de période", fill: "#7e8fb5", fontSize: 10, position: "insideTopRight" }} />

            {/* Cône de projection (P10–P90) */}
            <Area dataKey="band" stroke="none" fill="url(#bandFill)" isAnimationActive animationBegin={500} animationDuration={900} />
            {/* Médiane projetée */}
            <Line dataKey="p50" stroke={GOLD} strokeWidth={1.6} strokeDasharray="5 4" dot={false} isAnimationActive animationBegin={500} animationDuration={900} />
            {/* Valeur historique (aire dégradée) */}
            <Area dataKey="value" stroke={AZUR} strokeWidth={2.4} fill="url(#histFill)" dot={false} isAnimationActive animationDuration={1300} />

            {/* Marqueurs de bout de courbe */}
            {lastHist?.value != null && <ReferenceDot x={lastHist.date} y={lastHist.value} r={4} fill={AZUR} stroke="#0a0f1a" strokeWidth={2} />}
            {lastProj?.p50 != null && <ReferenceDot x={lastProj.date} y={lastProj.p50} r={4} fill={GOLD} stroke="#0a0f1a" strokeWidth={2} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Légende */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-foreground-muted">
        <span className="flex items-center gap-1.5">
          <Dot color={AZUR} /> Valeur historique
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 rounded" style={{ background: GOLD, opacity: 0.45 }} /> Projection P10–P90
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0 w-4 border-t border-dashed" style={{ borderColor: GOLD }} /> Médiane (P50)
        </span>
      </div>
    </motion.div>
  );
}
