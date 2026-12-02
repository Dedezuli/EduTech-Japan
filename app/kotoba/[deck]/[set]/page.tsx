import Link from "next/link";
import { notFound } from "next/navigation";
import { getDeck } from "@/lib/kotoba";
import { requireUser } from "@/lib/userAuth";
import { AppShell } from "@/components/AppShell";
import { KotobaTrainer } from "@/components/KotobaTrainer";
import { Ruby } from "@/components/Ruby";

export const dynamic = "force-dynamic";

export default async function KotobaSetPage({ params }: { params: Promise<{ deck: string; set: string }> }) {
  const { deck: deckId, set } = await params;
  const user = await requireUser(`/kotoba/${deckId}/${set}`);
  const deck = await getDeck(deckId);
  const setNo = Number(set);
  const current = deck?.sets.find((s) => s.setNo === setNo);
  if (!deck || !current) notFound();
  const next = deck.sets.find((s) => s.setNo === setNo + 1);
  const prev = deck.sets.find((s) => s.setNo === setNo - 1);

  return (
    <AppShell active="/kotoba" userName={user.name}>
      <nav className="mb-2 text-sm text-gray-500">
        <Link href="/kotoba" className="text-brand-700 hover:underline">
          Kotoba
        </Link>{" "}
        / <Ruby text={deck.level} /> / Set {setNo}
      </nav>
      <div className="mb-4 flex items-end gap-2">
        <h1 className="mr-auto text-2xl font-bold">
          Set {setNo}{" "}
          <span className="text-base font-normal text-gray-500">
            No. {current.words[0].no}–{current.words.at(-1)!.no} · {current.words.length} kata
          </span>
        </h1>
        {prev && (
          <Link href={`/kotoba/${deck.id}/${prev.setNo}`} className="rounded border border-gray-300 bg-white px-3 py-1 text-sm hover:bg-gray-50">
            ← Set {prev.setNo}
          </Link>
        )}
        {next && (
          <Link href={`/kotoba/${deck.id}/${next.setNo}`} className="rounded border border-gray-300 bg-white px-3 py-1 text-sm hover:bg-gray-50">
            Set {next.setNo} →
          </Link>
        )}
      </div>
      <KotobaTrainer
        deckId={deck.id}
        setNo={setNo}
        words={current.words}
        pool={deck.words}
        nextHref={next ? `/kotoba/${deck.id}/${next.setNo}` : undefined}
      />
    </AppShell>
  );
}
