"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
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

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground-muted">{children}</span>
  );
}

export default function SimulatorForm({ state, onChange, onSubmit, onPreset, loading }: Props) {
  // Texte brut du champ montant : autorise l'effacement / la saisie libre.
  // (Sans ça, le clamp à 1 réinjecte « 1 » à chaque frappe et bloque l'édition.)
  const [amountText, setAmountText] = useState(String(state.amount));
  useEffect(() => {
    // Resync uniquement si la valeur change de l'extérieur (preset), sans casser la frappe.
    setAmountText((prev) => (Number(prev) === state.amount ? prev : String(state.amount)));
  }, [state.amount]);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-6"
    >
      {/* Cryptomonnaie (select souligné) */}
      <label className="block">
        <FieldLabel>Cryptomonnaie</FieldLabel>
        <div className="relative">
          <select
            className="field appearance-none pr-7"
            value={state.coinId}
            onChange={(e) => onChange({ coinId: e.target.value })}
          >
            {COINS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.symbol}){c.hasFixture ? " ✓" : ""}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-foreground-muted" />
        </div>
      </label>

      {/* Montant */}
      <label className="block">
        <FieldLabel>Montant {state.frequency === "once" ? "(total)" : "(par versement)"}</FieldLabel>
        <div className="relative">
          <input
            type="number"
            min={1}
            step="any"
            inputMode="numeric"
            className="field pr-12"
            value={amountText}
            onChange={(e) => {
              const raw = e.target.value;
              setAmountText(raw);
              const n = Number(raw);
              if (raw !== "" && Number.isFinite(n) && n > 0) onChange({ amount: n });
            }}
            onBlur={() => {
              if (amountText === "" || !(Number(amountText) > 0)) setAmountText(String(state.amount));
            }}
          />
          <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-sm text-foreground-muted">
            EUR
          </span>
        </div>
      </label>

      {/* Fréquence (select souligné) */}
      <label className="block">
        <FieldLabel>Fréquence des versements</FieldLabel>
        <div className="relative">
          <select
            className="field appearance-none pr-7"
            value={state.frequency}
            onChange={(e) => onChange({ frequency: e.target.value as Frequency })}
          >
            {FREQ_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-foreground-muted" />
        </div>
      </label>

      {/* Dates */}
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <FieldLabel>Début</FieldLabel>
          <input
            type="date"
            min="2020-01-03"
            max={state.to}
            className="field"
            value={state.from}
            onChange={(e) => onChange({ from: e.target.value })}
          />
        </label>
        <label className="block">
          <FieldLabel>Fin</FieldLabel>
          <input
            type="date"
            min={state.from}
            max="2026-06-30"
            className="field"
            value={state.to}
            onChange={(e) => onChange({ to: e.target.value })}
          />
        </label>
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full px-4 py-3 text-sm font-semibold">
        {loading ? "Calcul en cours…" : "Lancer la simulation"}
      </button>

      <div>
        <p className="mb-2 text-xs text-foreground-muted">Exemples rapides</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onPreset(p.state)}
              className="rounded-full border border-border px-3 py-1.5 text-xs text-foreground-muted transition hover:border-primary hover:text-foreground"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
