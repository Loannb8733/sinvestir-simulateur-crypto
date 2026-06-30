"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { PricePoint } from "@/lib/math/dcaEngine";
import type { PriceSource } from "@/lib/services/priceService";
import { type SimState, encodeState } from "@/lib/share";
import { runSimulation, type SimulationOutput } from "@/lib/simulation";
import SimulatorForm from "./SimulatorForm";
import ResultCards from "./ResultCards";
import SimulationChart from "./SimulationChart";
import AiInsight from "./AiInsight";
import ShareBar from "./ShareBar";

type Output = SimulationOutput & { source: PriceSource };

interface Props {
  initialState: SimState;
  embedded?: boolean;
}

export default function Simulator({ initialState, embedded = false }: Props) {
  const [state, setState] = useState<SimState>(initialState);
  const [lastRun, setLastRun] = useState<SimState>(initialState);
  const [output, setOutput] = useState<Output | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (s: SimState) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/history?coin=${encodeURIComponent(s.coinId)}&from=${s.from}&to=${s.to}`);
        const data = (await res.json()) as { prices?: PricePoint[]; source?: PriceSource; error?: string };
        if (!res.ok || !data.prices || data.prices.length === 0) {
          throw new Error(
            data.error ??
              "Pas de données pour cette crypto en local — BTC et ETH fonctionnent hors-ligne ; les autres nécessitent CoinGecko (clé API en prod).",
          );
        }
        const sim = runSimulation(s, data.prices);
        setOutput({ ...sim, source: data.source ?? "fixtures" });
        setLastRun(s);
        if (!embedded && typeof window !== "undefined") {
          window.history.replaceState(null, "", `${window.location.pathname}?${encodeState(s).toString()}`);
        }
      } catch (e) {
        setOutput(null);
        setError(e instanceof Error ? e.message : "Erreur inattendue.");
      } finally {
        setLoading(false);
      }
    },
    [embedded],
  );

  // Calcul automatique au montage (utile pour les liens partagés / embeds).
  useEffect(() => {
    void run(initialState);
  }, [run, initialState]);

  const update = (patch: Partial<SimState>) => setState((prev) => ({ ...prev, ...patch }));
  const onPreset = (s: SimState) => {
    setState(s);
    void run(s);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <SimulatorForm state={state} onChange={update} onSubmit={() => run(state)} onPreset={onPreset} loading={loading} />

      <div className="min-w-0 space-y-5">
        {loading && (
          <div className="glass flex h-[200px] items-center justify-center rounded-2xl text-foreground-muted">
            <Loader2 className="mr-2 animate-spin" size={18} /> Récupération des prix &amp; calcul…
          </div>
        )}

        {error && !loading && (
          <div className="glass flex items-center gap-2 rounded-2xl p-4 text-sm text-loss ring-1 ring-loss/30">
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {output && !loading && (
            <motion.div
              key={`${lastRun.coinId}-${lastRun.from}-${lastRun.to}-${lastRun.frequency}-${lastRun.amount}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-5"
            >
              <ResultCards result={output.result} source={output.source} />
              <SimulationChart data={output.chartData} boundaryDate={output.projectionStartDate} />
              <AiInsight insight={output.insight} />
              {!embedded && <ShareBar state={lastRun} />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
