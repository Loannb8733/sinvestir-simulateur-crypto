import { decodeState } from "@/lib/share";
import Simulator from "@/components/Simulator";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const initialState = decodeState(sp);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-14">
      <header className="mb-10">
        <p className="mb-2 text-sm font-medium uppercase tracking-widest text-primary">S’investir · Simulateurs</p>
        <h1 className="text-4xl font-bold sm:text-5xl">
          <span className="text-gold-gradient">Simulateur Crypto</span>
        </h1>
        <p className="mt-3 max-w-2xl text-foreground-muted">
          Découvre ce que ton investissement aurait{" "}
          <span className="font-semibold text-foreground">réellement</span> rapporté, sur les vrais prix historiques —
          puis projette l’incertitude du futur.
        </p>
      </header>

      <Simulator initialState={initialState} />

      <footer className="mt-14 border-t border-border pt-5 text-xs text-foreground-muted">
        Backtest sur données de marché historiques · Projection probabiliste (Monte Carlo) · Outil éducatif, pas un
        conseil en investissement.
      </footer>
    </main>
  );
}
