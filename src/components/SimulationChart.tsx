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
    <div className="glass rounded-lg px-3 py-2 text-xs">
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

interface Props {
  data: ChartPoint[];
  boundaryDate: string;
}

export default function SimulationChart({ data, boundaryDate }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="glass rounded-2xl p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 rounded" style={{ background: AZUR }} /> Valeur historique
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 rounded" style={{ background: GOLD, opacity: 0.5 }} /> Projection P10–P90
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0 w-4 border-t border-dashed" style={{ borderColor: GOLD }} /> Médiane (P50)
        </span>
      </div>

      <div className="h-[340px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tickFormatter={monthYear} minTickGap={48} tick={{ fill: "#9ca3af", fontSize: 11 }} stroke="#1e293b" />
            <YAxis tickFormatter={formatCompactEUR} width={62} tick={{ fill: "#9ca3af", fontSize: 11 }} stroke="#1e293b" />
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <Tooltip content={(props: any) => <ChartTooltip active={props.active} payload={props.payload} label={props.label} />} />
            <ReferenceLine
              x={boundaryDate}
              stroke="#475569"
              strokeDasharray="4 4"
              label={{ value: "fin de période", fill: "#9ca3af", fontSize: 10, position: "insideTopRight" }}
            />
            <Area dataKey="band" stroke="none" fill={GOLD} fillOpacity={0.16} isAnimationActive animationBegin={500} animationDuration={900} />
            <Line dataKey="p50" stroke={GOLD} strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive animationBegin={500} animationDuration={900} />
            <Line dataKey="value" stroke={AZUR} strokeWidth={2.4} dot={false} isAnimationActive animationDuration={1300} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
