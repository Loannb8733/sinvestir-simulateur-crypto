import { decodeState } from "@/lib/share";
import Simulator from "@/components/Simulator";

// Version embarquable (iframe) : pas de chrome de site, juste le simulateur.
export default async function EmbedPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const initialState = decodeState(sp);

  return (
    <main className="w-full p-3 sm:p-4">
      <Simulator initialState={initialState} embedded />
    </main>
  );
}
