import type { KotobaRecord } from "@/lib/db";
import type { KotobaDeck } from "@/lib/kotoba";
import { KOTOBA_MODE_LABEL, type KotobaMode } from "@/lib/kotobaShared";
import { Ruby } from "./Ruby";

function fmtDate(ms: number) {
  return new Date(ms).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "short", timeStyle: "short" });
}

/** Ringkasan belajar kotoba: set dikuasai, kata yang sudah dikuasai, dan sesi terakhir. */
export function KotobaProgress({ decks, results }: { decks: KotobaDeck[]; results: KotobaRecord[] }) {
  if (decks.length === 0) return null;
  return (
    <section className="break-inside-avoid rounded-lg border border-gray-200 bg-white p-5 shadow-sm print:border-gray-400 print:shadow-none">
      <h2 className="mb-3 font-bold">
        Kotoba <span className="font-normal text-gray-500">語彙 · Kosakata</span>
      </h2>
      {decks.map((deck) => {
        const rs = results.filter((r) => r.deckId === deck.id);
        const quiz = rs.filter((r) => r.mode !== "kartu");
        const best = (setNo: number, mode: string) =>
          Math.max(0, ...rs.filter((r) => r.setNo === setNo && r.mode === mode).map((r) => r.score));
        const mastered = deck.sets.filter((s) => best(s.setNo, "jp-id") >= 80 && best(s.setNo, "id-jp") >= 80);
        // Kata dikuasai: muncul di sesi kuis terakhir set itu tanpa salah.
        let wordsKnown = 0;
        for (const s of deck.sets) {
          const last = quiz.filter((r) => r.setNo === s.setNo).at(-1);
          if (last) wordsKnown += last.total - last.wrong.length;
        }
        const avg = quiz.length ? Math.round(quiz.reduce((n, r) => n + r.score, 0) / quiz.length) : null;
        return (
          <div key={deck.id} className="space-y-3">
            <div className="leading-[2.2] text-sm text-brand-700">
              <Ruby text={deck.level} /> · {deck.words.length} kata
            </div>
            <dl className="grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded bg-gray-50 p-2">
                <dt className="text-gray-500">Set dikuasai</dt>
                <dd className="text-xl font-bold">
                  {mastered.length}/{deck.sets.length}
                </dd>
              </div>
              <div className="rounded bg-gray-50 p-2">
                <dt className="text-gray-500">Kata dikuasai</dt>
                <dd className="text-xl font-bold">{Math.round((wordsKnown / deck.words.length) * 100)}%</dd>
                <dd className="text-xs text-gray-500">
                  {wordsKnown}/{deck.words.length}
                </dd>
              </div>
              <div className="rounded bg-gray-50 p-2">
                <dt className="text-gray-500">Rata-rata kuis</dt>
                <dd className="text-xl font-bold">{avg === null ? "–" : `${avg}%`}</dd>
                <dd className="text-xs text-gray-500">{quiz.length} sesi</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-1" aria-label="Status per set">
              {deck.sets.map((s) => {
                const a = best(s.setNo, "jp-id");
                const b = best(s.setNo, "id-jp");
                const m = Math.min(a, b);
                const tone =
                  a >= 80 && b >= 80
                    ? "bg-brand-600 text-white"
                    : rs.some((r) => r.setNo === s.setNo)
                      ? m >= 60 || Math.max(a, b) >= 60
                        ? "bg-amber-300 text-black"
                        : "bg-red-400 text-white"
                      : "bg-gray-200 text-gray-500";
                return (
                  <span
                    key={s.setNo}
                    title={`Set ${s.setNo}: JP→ID ${a}%, ID→JP ${b}%`}
                    className={`flex h-7 w-7 items-center justify-center rounded text-xs font-bold ${tone}`}
                  >
                    {s.setNo}
                  </span>
                );
              })}
            </div>
            <p className="text-xs text-gray-500">Hijau = dikuasai (kedua kuis ≥80%), kuning = sedang dipelajari, abu-abu = belum.</p>
            {rs.length > 0 && (
              <ul className="divide-y divide-gray-100 text-sm">
                {[...rs]
                  .reverse()
                  .slice(0, 8)
                  .map((r) => (
                    <li key={r.id} className="flex flex-wrap gap-x-3 py-1.5">
                      <span className="w-28 text-gray-500 tabular-nums">{fmtDate(r.createdAt)}</span>
                      <span className="flex-1">
                        Set {r.setNo} · {KOTOBA_MODE_LABEL[r.mode as KotobaMode] ?? r.mode}
                      </span>
                      <span className={`font-bold tabular-nums ${r.score >= 80 ? "text-brand-700" : r.score >= 60 ? "text-amber-700" : "text-red-600"}`}>
                        {r.score}% ({r.correct}/{r.total})
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}
