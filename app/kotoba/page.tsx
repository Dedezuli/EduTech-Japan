import Link from "next/link";
import { listKotobaResults } from "@/lib/db";
import { listDecks } from "@/lib/kotoba";
import { requireUser } from "@/lib/userAuth";
import { AppShell } from "@/components/AppShell";
import { Ruby } from "@/components/Ruby";

export const dynamic = "force-dynamic";

/** Folder kotoba: daftar set kosakata dan status belajar peserta. */
export default async function KotobaHome() {
  const user = await requireUser("/kotoba");
  const [decks, results] = await Promise.all([listDecks(), listKotobaResults({ userId: user.id })]);

  return (
    <AppShell active="/kotoba" userName={user.name}>
      <h1 className="text-2xl font-bold">
        Kotoba <span className="text-lg font-medium text-gray-500">語彙 · Kosakata</span>
      </h1>
      <p className="mt-1 text-sm text-gray-600">
        Hafalkan istilah ujian per set (30 kata). Tiap set punya daftar kata, kartu hafalan, dan kuis dua arah.
        Set dianggap <b className="text-brand-700">dikuasai</b> jika kuis JP→ID dan ID→JP masing-masing ≥ 80%.
      </p>

      {decks.length === 0 && (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Belum ada daftar kotoba. Letakkan file JSON di folder <code>data/kotoba/</code>.
        </p>
      )}

      {decks.map((deck) => {
        const rs = results.filter((r) => r.deckId === deck.id);
        const best = (setNo: number, mode: string) => {
          const xs = rs.filter((r) => r.setNo === setNo && r.mode === mode).map((r) => r.score);
          return xs.length ? Math.max(...xs) : null;
        };
        const mastered = deck.sets.filter((s) => (best(s.setNo, "jp-id") ?? 0) >= 80 && (best(s.setNo, "id-jp") ?? 0) >= 80).length;
        return (
          <section key={deck.id} className="mt-6">
            <h2 className="flex flex-wrap items-center gap-2 border-b-2 border-brand-600 pb-1 text-lg font-bold leading-[2.2]">
              <span aria-hidden>📁</span>
              <span>KOTOBA</span>
              <Ruby text={deck.level} />
              <span className="ml-auto text-sm font-normal text-gray-500">
                {deck.words.length} kata · {deck.sets.length} set
              </span>
            </h2>
            <div className="mt-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold">Set dikuasai</span>
                <span className="tabular-nums">
                  <b className="text-brand-700">{mastered}</b> / {deck.sets.length}
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-gray-200">
                <div className="h-full bg-brand-600" style={{ width: `${(mastered / deck.sets.length) * 100}%` }} />
              </div>
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {deck.sets.map((s) => {
                const a = best(s.setNo, "jp-id");
                const b = best(s.setNo, "id-jp");
                const done = (a ?? 0) >= 80 && (b ?? 0) >= 80;
                const started = a !== null || b !== null || rs.some((r) => r.setNo === s.setNo);
                return (
                  <li key={s.setNo}>
                    <Link
                      href={`/kotoba/${deck.id}/${s.setNo}`}
                      className={`block rounded-lg border-2 p-3 transition-colors hover:shadow-sm ${
                        done ? "border-brand-600 bg-brand-50" : started ? "border-accent-400 bg-white" : "border-gray-200 bg-white hover:border-brand-500"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">Set {s.setNo}</span>
                        {done && <span className="text-xs font-bold text-brand-700">✓ Dikuasai</span>}
                      </div>
                      <div className="text-xs text-gray-500">
                        No. {s.words[0].no}–{s.words.at(-1)!.no} · {s.words.length} kata
                      </div>
                      <div className="mt-1 truncate text-sm">{s.words.slice(0, 3).map((w) => w.jp).join("・")}…</div>
                      <div className="mt-2 flex gap-2 text-xs tabular-nums text-gray-600">
                        <span>JP→ID {a === null ? "–" : `${a}%`}</span>
                        <span>ID→JP {b === null ? "–" : `${b}%`}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {deck.source && <p className="mt-3 text-xs text-gray-400">Sumber daftar kata: {deck.source}</p>}
          </section>
        );
      })}
    </AppShell>
  );
}
