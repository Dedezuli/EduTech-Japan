"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { finishKotoba } from "@/app/kotoba/actions";
import { KOTOBA_MODE_LABEL, shuffle, toRuby, type KotobaMode, type KotobaWord } from "@/lib/kotobaShared";
import { Ruby } from "./Ruby";

type Tab = "daftar" | KotobaMode;

const TABS: { id: Tab; label: string; short: string }[] = [
  { id: "daftar", label: "Daftar kata", short: "Daftar" },
  { id: "kartu", label: KOTOBA_MODE_LABEL.kartu, short: "Kartu" },
  { id: "jp-id", label: KOTOBA_MODE_LABEL["jp-id"], short: "JP→ID" },
  { id: "id-jp", label: KOTOBA_MODE_LABEL["id-jp"], short: "ID→JP" },
];

/** Kata Jepang dengan furigana. */
function Word({ w, size = "text-2xl" }: { w: KotobaWord; size?: string }) {
  return (
    <span className={`font-bold leading-[2.2] ${size}`}>
      <Ruby text={toRuby(w.jp, w.kana)} />
    </span>
  );
}

type Summary = { correct: number; total: number; wrong: KotobaWord[]; saved: "idle" | "saving" | "ok" | "error" };

/**
 * Latihan kotoba untuk satu set (±30 kata):
 * daftar kata, kartu hafalan (balik kartu, tandai hafal/belum), dan kuis pilihan ganda dua arah.
 */
export function KotobaTrainer({
  deckId,
  setNo,
  words,
  pool,
  nextHref,
}: {
  deckId: string;
  setNo: number;
  words: KotobaWord[];
  /** Semua kata di deck, untuk pilihan pengecoh */
  pool: KotobaWord[];
  nextHref?: string;
}) {
  const [tab, setTab] = useState<Tab>("daftar");
  const [runKey, setRunKey] = useState(0);

  const start = (t: Tab) => {
    setTab(t);
    setRunKey((k) => k + 1);
  };

  return (
    <div>
      <div role="tablist" aria-label="Mode latihan" className="grid grid-cols-4 gap-1 rounded-lg bg-gray-200 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => start(t.id)}
            className={`rounded-md px-2 py-2 text-sm font-bold transition-colors ${
              tab === t.id ? "bg-white text-brand-700 shadow-sm" : "text-gray-600 hover:bg-white/60"
            }`}
          >
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === "daftar" && <WordList words={words} onStart={start} />}
        {tab === "kartu" && <Flashcards key={runKey} deckId={deckId} setNo={setNo} words={words} nextHref={nextHref} onRestart={() => start("kartu")} />}
        {(tab === "jp-id" || tab === "id-jp") && (
          <Quiz
            key={runKey}
            mode={tab}
            deckId={deckId}
            setNo={setNo}
            words={words}
            pool={pool}
            nextHref={nextHref}
            onRestart={() => start(tab)}
          />
        )}
      </div>
    </div>
  );
}

function WordList({ words, onStart }: { words: KotobaWord[]; onStart: (t: Tab) => void }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 p-3">
        <p className="mr-auto text-sm text-gray-600">{words.length} kata. Pelajari dulu, lalu uji dengan kartu atau kuis.</p>
        <button onClick={() => onStart("kartu")} className="rounded bg-brand-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-brand-700">
          Mulai kartu
        </button>
        <button onClick={() => onStart("jp-id")} className="rounded border border-brand-600 px-3 py-1.5 text-sm font-bold text-brand-700 hover:bg-brand-50">
          Mulai kuis
        </button>
      </div>
      <ol className="divide-y divide-gray-100">
        {words.map((w) => (
          <li key={w.no} className="flex items-center gap-3 px-3 py-1.5">
            <span className="w-9 shrink-0 text-right text-xs text-gray-400 tabular-nums">{w.no}</span>
            <span className="min-w-0 flex-1">
              <Word w={w} size="text-lg" />
            </span>
            <span className="w-2/5 shrink-0 text-sm text-gray-800">{w.id}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function useSave(deckId: string, setNo: number, mode: KotobaMode) {
  return useCallback(
    async (correct: number, total: number, wrong: KotobaWord[]) => {
      await finishKotoba({ deckId, setNo, mode, correct, total, wrong: wrong.map((w) => w.no) });
    },
    [deckId, setNo, mode],
  );
}

function Flashcards({
  deckId,
  setNo,
  words,
  nextHref,
  onRestart,
}: {
  deckId: string;
  setNo: number;
  words: KotobaWord[];
  nextHref?: string;
  onRestart: () => void;
}) {
  const [order] = useState(() => shuffle(words));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<KotobaWord[]>([]);
  const [unknown, setUnknown] = useState<KotobaWord[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const save = useSave(deckId, setNo, "kartu");
  const w = order[i];

  const mark = (ok: boolean) => {
    const k = ok ? [...known, w] : known;
    const u = ok ? unknown : [...unknown, w];
    setKnown(k);
    setUnknown(u);
    setFlipped(false);
    if (i + 1 < order.length) setI(i + 1);
    else {
      const s: Summary = { correct: k.length, total: order.length, wrong: u, saved: "saving" };
      setSummary(s);
      save(k.length, order.length, u)
        .then(() => setSummary({ ...s, saved: "ok" }))
        .catch(() => setSummary({ ...s, saved: "error" }));
    }
  };

  useEffect(() => {
    if (summary) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && (e.key === "ArrowRight" || e.key === "2")) mark(true);
      else if (flipped && (e.key === "ArrowLeft" || e.key === "1")) mark(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (summary) return <SummaryCard summary={summary} label="Hafal" nextHref={nextHref} onRestart={onRestart} />;

  return (
    <div>
      <Progress i={i} total={order.length} right={known.length} wrong={unknown.length} />
      <button
        onClick={() => setFlipped((f) => !f)}
        className="mt-3 flex min-h-64 w-full flex-col items-center justify-center rounded-xl border-2 border-brand-600 bg-white p-6 text-center shadow-sm"
        aria-label="Balik kartu"
      >
        <Word w={w} size="text-4xl" />
        {flipped ? (
          <div className="mt-4 border-t border-gray-200 pt-4">
            <div className="text-sm text-gray-500">{w.kana || w.jp}</div>
            <div className="mt-1 text-xl font-bold text-brand-700">{w.id}</div>
          </div>
        ) : (
          <div className="mt-6 text-sm text-gray-400">Ketuk kartu untuk melihat arti</div>
        )}
      </button>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          onClick={() => mark(false)}
          disabled={!flipped}
          className="rounded-lg border-2 border-red-400 bg-white py-3 font-bold text-red-600 hover:bg-red-50 disabled:opacity-40"
        >
          ✕ Belum hafal
        </button>
        <button
          onClick={() => mark(true)}
          disabled={!flipped}
          className="rounded-lg bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-40"
        >
          ○ Sudah hafal
        </button>
      </div>
    </div>
  );
}

function makeQuestions(words: KotobaWord[], pool: KotobaWord[], mode: "jp-id" | "id-jp") {
  return shuffle(words).map((w) => {
    const field = mode === "jp-id" ? "id" : "jp";
    const seen = new Set([w[field]]);
    const distractors: KotobaWord[] = [];
    for (const d of shuffle(pool)) {
      if (distractors.length === 3) break;
      if (d.no === w.no || seen.has(d[field])) continue;
      seen.add(d[field]);
      distractors.push(d);
    }
    return { w, options: shuffle([w, ...distractors]) };
  });
}

function Quiz({
  mode,
  deckId,
  setNo,
  words,
  pool,
  nextHref,
  onRestart,
}: {
  mode: "jp-id" | "id-jp";
  deckId: string;
  setNo: number;
  words: KotobaWord[];
  pool: KotobaWord[];
  nextHref?: string;
  onRestart: () => void;
}) {
  const [qs] = useState(() => makeQuestions(words, pool, mode));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState<KotobaWord[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const save = useSave(deckId, setNo, mode);
  const q = qs[i];
  const answered = picked !== null;

  const pick = (no: number) => {
    if (answered) return;
    setPicked(no);
    if (no === q.w.no) setRight((r) => r + 1);
    else setWrong((ws) => [...ws, q.w]);
  };
  const next = () => {
    if (i + 1 < qs.length) {
      setI(i + 1);
      setPicked(null);
      return;
    }
    const s: Summary = { correct: right, total: qs.length, wrong, saved: "saving" };
    setSummary(s);
    save(right, qs.length, wrong)
      .then(() => setSummary({ ...s, saved: "ok" }))
      .catch(() => setSummary({ ...s, saved: "error" }));
  };

  useEffect(() => {
    if (summary) return;
    const onKey = (e: KeyboardEvent) => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const o = q.options[Number(e.key) - 1];
        if (o) pick(o.no);
      } else if ((e.key === "Enter" || e.key === "ArrowRight") && answered) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const options = useMemo(() => q?.options ?? [], [q]);
  if (summary) return <SummaryCard summary={summary} label="Benar" nextHref={nextHref} onRestart={onRestart} />;

  return (
    <div>
      <Progress i={i} total={qs.length} right={right} wrong={wrong.length} />
      <div className="mt-3 rounded-xl border-2 border-brand-600 bg-white p-6 text-center shadow-sm">
        <div className="text-xs font-bold tracking-wide text-gray-400">
          {mode === "jp-id" ? "Apa artinya?" : "日本語で何と言いますか？ · Bahasa Jepangnya?"}
        </div>
        <div className="mt-2">
          {mode === "jp-id" ? <Word w={q.w} size="text-4xl" /> : <span className="text-2xl font-bold">{q.w.id}</span>}
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        {options.map((o, k) => {
          const isAns = o.no === q.w.no;
          const isPick = o.no === picked;
          let cls = "border-slate-400 bg-white hover:bg-accent-200/40";
          if (answered) {
            if (isAns) cls = "border-brand-700 bg-brand-50";
            else if (isPick) cls = "border-red-500 bg-red-50";
            else cls = "border-gray-200 bg-white text-gray-400";
          }
          return (
            <button
              key={o.no}
              onClick={() => pick(o.no)}
              disabled={answered}
              className={`flex items-center gap-3 rounded-lg border-2 px-4 py-2 text-left transition-colors ${cls}`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                {"アイウエ"[k]}
              </span>
              <span className="min-w-0 flex-1">
                {mode === "jp-id" ? <span className="text-base">{o.id}</span> : <Word w={o} size="text-xl" />}
              </span>
              {answered && isAns && <span className="font-bold text-brand-700">○</span>}
              {answered && isPick && !isAns && <span className="font-bold text-red-600">×</span>}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mt-3 flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm">
          <div className="min-w-0 flex-1 text-sm">
            <span className={picked === q.w.no ? "font-bold text-brand-700" : "font-bold text-red-600"}>
              {picked === q.w.no ? "○ 正解 · Benar" : "× 不正解 · Salah"}
            </span>
            <div className="mt-1">
              <Word w={q.w} size="text-base" /> = {q.w.id}
            </div>
          </div>
          <button onClick={next} className="shrink-0 rounded-lg bg-brand-600 px-5 py-3 font-bold text-white hover:bg-brand-700">
            {i + 1 < qs.length ? "次へ" : "Selesai"}
          </button>
        </div>
      )}
    </div>
  );
}

function Progress({ i, total, right, wrong }: { i: number; total: number; right: number; wrong: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm text-gray-600">
        <span className="tabular-nums">
          {i + 1} / {total}
        </span>
        <span className="tabular-nums">
          <span className="font-bold text-brand-700">○ {right}</span> · <span className="font-bold text-red-600">× {wrong}</span>
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full bg-brand-600 transition-all" style={{ width: `${(i / total) * 100}%` }} />
      </div>
    </div>
  );
}

function SummaryCard({
  summary,
  label,
  nextHref,
  onRestart,
}: {
  summary: Summary;
  label: string;
  nextHref?: string;
  onRestart: () => void;
}) {
  const pct = summary.total ? Math.round((summary.correct / summary.total) * 100) : 0;
  const good = pct >= 80;
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="text-center">
        <div className={`text-5xl font-bold tabular-nums ${good ? "text-brand-700" : pct >= 60 ? "text-amber-600" : "text-red-600"}`}>
          {pct}%
        </div>
        <div className="mt-1 text-gray-600">
          {label} {summary.correct} dari {summary.total} kata
        </div>
        <div className="mt-1 text-xs text-gray-400">
          {summary.saved === "saving" && "Menyimpan hasil…"}
          {summary.saved === "ok" && "Hasil tersimpan ke perkembangan."}
          {summary.saved === "error" && <span className="text-red-600">Gagal menyimpan hasil. Cek koneksi.</span>}
        </div>
      </div>
      {summary.wrong.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-1 text-sm font-bold text-red-600">Perlu diulang ({summary.wrong.length})</h3>
          <ul className="divide-y divide-gray-100 rounded border border-red-100">
            {summary.wrong.map((w) => (
              <li key={w.no} className="flex items-center gap-3 px-3 py-1">
                <span className="min-w-0 flex-1">
                  <Word w={w} size="text-lg" />
                </span>
                <span className="w-2/5 text-sm">{w.id}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button onClick={onRestart} className="rounded-lg border-2 border-brand-600 py-2.5 font-bold text-brand-700 hover:bg-brand-50">
          Ulangi
        </button>
        {nextHref ? (
          <Link href={nextHref} className="rounded-lg bg-brand-600 py-2.5 text-center font-bold text-white hover:bg-brand-700">
            Set berikutnya →
          </Link>
        ) : (
          <Link href="/kotoba" className="rounded-lg bg-brand-600 py-2.5 text-center font-bold text-white hover:bg-brand-700">
            Daftar set
          </Link>
        )}
      </div>
    </div>
  );
}
