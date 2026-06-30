"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Info, Loader2 } from "lucide-react";
import type { PricePoint } from "@/lib/math/dcaEngine";
import type { PriceSource } from "@/lib/services/priceService";
import { type SimState, encodeState } from "@/lib/share";
import { coinLabel } from "@/lib/data/coins";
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

function Header() {
  return (
    <header className="mb-9 text-center">
      <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.3em] text-primary">
        S’investir · Simulateurs
      </p>
      <div className="flex items-center justify-center gap-3 sm:gap-4">
        <span className="hidden h-px w-12 bg-gradient-to-l from-primary/70 to-transparent sm:block" />
        <span className="hidden h-1.5 w-1.5 rotate-45 bg-primary sm:block" />
        <h1 className="text-2xl font-bold uppercase tracking-wide sm:text-[2.4rem] sm:leading-tight">
          Simulateur Crypto
        </h1>
        <span className="hidden h-1.5 w-1.5 rotate-45 bg-primary sm:block" />
        <span className="hidden h-px w-12 bg-gradient-to-r from-primary/70 to-transparent sm:block" />
      </div>
      <p className="mt-3 text-base font-medium text-primary sm:text-lg">
        Découvrez ce que votre investissement crypto aurait réellement rapporté.
      </p>
      <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-foreground-muted">
        Sur les vrais prix de marché historiques — pas une calculette d’intérêts composés — puis une projection
        probabiliste de l’incertitude future.
      </p>
      <div className="card mx-auto mt-5 flex max-w-2xl items-start gap-3 p-3 text-left text-xs text-foreground-muted">
        <Info size={16} className="mt-0.5 shrink-0 text-primary" />
        <span>
          Outil éducatif et illustratif. Backtest sur données passées — ne constitue pas un conseil en investissement.
          Les crypto-actifs présentent une volatilité élevée.
        </span>
      </div>
    </header>
  );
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

  useEffect(() => {
    void run(initialState);
  }, [run, initialState]);

  const update = (patch: Partial<SimState>) => setState((prev) => ({ ...prev, ...patch }));
  const onPreset = (s: SimState) => {
    setState(s);
    void run(s);
  };

  return (
    <div>
      <Header />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <SimulatorForm state={state} onChange={update} onSubmit={() => run(state)} onPreset={onPreset} loading={loading} />

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="h-6 w-1 rounded-full bg-primary" />
              <h2 className="text-xl font-semibold">Vos résultats</h2>
            </div>
            {output && !loading && !embedded && <ShareBar state={lastRun} />}
          </div>

          {loading && (
            <div className="card flex h-[220px] items-center justify-center text-sm text-foreground-muted">
              <Loader2 className="mr-2 animate-spin" size={18} /> Récupération des prix &amp; calcul…
            </div>
          )}
          {error && !loading && (
            <div className="card flex items-start gap-2 p-4 text-sm text-loss ring-1 ring-loss/30">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}
          {output && !loading && (
            <ResultCards result={output.result} source={output.source} coinLabel={coinLabel(lastRun.coinId)} />
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {output && !loading && (
          <motion.div
            key={`${lastRun.coinId}-${lastRun.from}-${lastRun.to}-${lastRun.frequency}-${lastRun.amount}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-6 space-y-5"
          >
            <SimulationChart data={output.chartData} boundaryDate={output.projectionStartDate} />
            <AiInsight insight={output.insight} facts={output.facts} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
