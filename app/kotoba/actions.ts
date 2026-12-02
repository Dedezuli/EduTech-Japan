"use server";

import { saveKotobaResult } from "@/lib/db";
import { getDeck } from "@/lib/kotoba";
import { currentUser } from "@/lib/userAuth";

/** Simpan hasil satu sesi kotoba (kartu / kuis). */
export async function finishKotoba(input: {
  deckId: string;
  setNo: number;
  mode: string;
  correct: number;
  total: number;
  wrong: number[];
}) {
  const user = await currentUser();
  if (!user) throw new Error("Belum login");
  const deck = await getDeck(String(input.deckId));
  const set = deck?.sets.find((s) => s.setNo === Number(input.setNo));
  if (!deck || !set) throw new Error("Set tidak ditemukan");
  const valid = new Set(set.words.map((w) => w.no));
  const r = await saveKotobaResult({
    userId: user.id,
    deckId: deck.id,
    setNo: set.setNo,
    mode: String(input.mode),
    correct: Number(input.correct) || 0,
    total: Math.min(Number(input.total) || 0, set.words.length),
    wrong: (Array.isArray(input.wrong) ? input.wrong : []).map(Number).filter((n) => valid.has(n)),
  });
  return { id: r.id, score: r.score };
}
