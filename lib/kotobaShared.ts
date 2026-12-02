/** Tipe & helper kotoba yang aman dipakai di browser maupun server. */

export interface KotobaWord {
  /** Nomor urut di daftar sumber */
  no: number;
  /** Tulisan Jepang (kanji/kana) */
  jp: string;
  /** Bacaan hiragana/katakana (boleh kosong untuk kata katakana) */
  kana: string;
  /** Arti bahasa Indonesia */
  id: string;
}

export interface KotobaSet {
  deckId: string;
  setNo: number;
  words: KotobaWord[];
}

export type KotobaMode = "kartu" | "jp-id" | "id-jp";

export const KOTOBA_MODE_LABEL: Record<KotobaMode, string> = {
  kartu: "Kartu hafalan",
  "jp-id": "Kuis Jepang → Indonesia",
  "id-jp": "Kuis Indonesia → Jepang",
};

const KANA = /[぀-ヿー・]/;
const HIRA = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/**
 * Ubah kata + bacaan menjadi format furigana {漢字|かな}, dengan okurigana/kana di luar ruby.
 * Contoh: 締める + しめる → {締|し}める ; 問題の明確化 → {問題|もんだい}の{明確化|めいかくか}
 */
export function toRuby(jp: string, kana: string): string {
  if (!kana || !/[一-鿿々]/.test(jp)) return jp;
  // Pecah kata menjadi potongan kanji dan potongan kana.
  const parts = jp.match(/[぀-ヿー・]+|[^぀-ヿー・]+/g) ?? [jp];
  const pattern =
    "^" +
    parts
      .map((p) => (KANA.test(p[0]) ? HIRA(p).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : "(.+?)"))
      .join("") +
    "$";
  const m = HIRA(kana).match(new RegExp(pattern));
  if (!m) return `{${jp}|${kana}}`;
  let g = 1;
  return parts
    .map((p) => {
      if (KANA.test(p[0])) return p;
      const r = m[g++];
      return /[一-鿿々]/.test(p) ? `{${p}|${r}}` : p;
    })
    .join("");
}

/** Acak urutan (Fisher–Yates). */
export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
