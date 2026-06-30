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
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12">
      <Simulator initialState={initialState} />
      <footer className="mt-12 border-t border-border pt-5 text-center text-xs text-foreground-muted">
        Backtest sur données de marché historiques · Projection probabiliste (Monte Carlo) · Outil éducatif, pas un
        conseil en investissement.
      </footer>
    </main>
  );
}
