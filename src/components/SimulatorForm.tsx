"use client";

import type { Frequency } from "@/lib/math/dcaEngine";
import type { SimState } from "@/lib/share";
import { COINS } from "@/lib/data/coins";

const FREQ_OPTIONS: { value: Frequency; label: string }[] = [
  { value: "once", label: "Une seule fois" },
  { value: "daily", label: "Quotidien" },
  { value: "weekly", label: "Hebdomadaire" },
  { value: "monthly", label: "Mensuel" },
];

const PRESETS: { label: string; state: SimState }[] = [
  { label: "100 €/mois · BTC", state: { coinId: "bitcoin", amount: 100, frequency: "monthly", from: "2022-01-01", to: "2026-06-01" } },
  { label: "1 000 € one-shot · ETH", state: { coinId: "ethereum", amount: 1000, frequency: "once", from: "2022-06-01", to: "2026-06-01" } },
  { label: "50 €/sem · ETH", state: { coinId: "ethereum", amount: 50, frequency: "weekly", from: "2023-01-01", to: "2026-06-01" } },
];

interface Props {
  state: SimState;
  onChange: (patch: Partial<SimState>) => void;
  onSubmit: () => void;
  onPreset: (s: SimState) => void;
  loading: boolean;
}

const FIELD =
  "w-full rounded-lg border border-border bg-surface/60 px-3 py-2.5 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";
const LABEL = "mb-1.5 block text-xs font-medium uppercase tracking-wide text-foreground-muted";

export default function SimulatorForm({ state, onChange, onSubmit, onPreset, loading }: Props) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="glass h-fit rounded-2xl p-5 sm:p-6"
    >
      <h2 className="mb-5 text-lg font-semibold text-foreground">Paramètres</h2>

      <div className="space-y-4">
        <div>
          <label className={LABEL} htmlFor="coin">Cryptomonnaie</label>
          <select id="coin" className={FIELD} value={state.coinId} onChange={(e) => onChange({ coinId: e.target.value })}>
            {COINS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.symbol}){c.hasFixture ? " ✓" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL} htmlFor="amount">
            Montant {state.frequency === "once" ? "(total)" : "(par versement)"}
          </label>
          <div className="relative">
            <input
              id="amount"
              type="number"
              min={1}
              step={10}
              className={`${FIELD} pr-9`}
              value={state.amount}
              onChange={(e) => onChange({ amount: Math.max(1, Number(e.target.value) || 0) })}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted">€</span>
          </div>
        </div>

        <div>
          <label className={LABEL} htmlFor="freq">Fréquence</label>
          <select id="freq" className={FIELD} value={state.frequency} onChange={(e) => onChange({ frequency: e.target.value as Frequency })}>
            {FREQ_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL} htmlFor="from">Début</label>
            <input id="from" type="date" min="2015-01-01" max={state.to} className={FIELD} value={state.from} onChange={(e) => onChange({ from: e.target.value })} />
          </div>
          <div>
            <label className={LABEL} htmlFor="to">Fin</label>
            <input id="to" type="date" min={state.from} max="2026-06-30" className={FIELD} value={state.to} onChange={(e) => onChange({ to: e.target.value })} />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="bg-golden mt-6 w-full rounded-xl px-4 py-3 font-semibold text-[#0a0f1a] transition hover:brightness-105 disabled:opacity-60"
      >
        {loading ? "Calcul en cours…" : "Lancer la simulation"}
      </button>

      <div className="mt-5">
        <p className="mb-2 text-xs text-foreground-muted">Exemples rapides</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onPreset(p.state)}
              className="rounded-full border border-border bg-surface/40 px-3 py-1.5 text-xs text-foreground-muted transition hover:border-primary hover:text-foreground"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
