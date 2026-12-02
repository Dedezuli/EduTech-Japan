import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { KotobaSet, KotobaWord } from "./kotobaShared";

/**
 * Daftar kotoba dibaca dari data/kotoba/*.json (tidak ikut di-commit, materi internal).
 * Format file: { id, title, level, source, words: [{ no, jp, kana, id }] }
 */
export interface KotobaDeck {
  id: string;
  title: string;
  level: string;
  source?: string;
  words: KotobaWord[];
  sets: KotobaSet[];
}

export const SET_SIZE = 30;
const DIR = path.join(process.cwd(), "data", "kotoba");

async function loadDeck(file: string): Promise<KotobaDeck | null> {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(DIR, file), "utf8")) as Omit<KotobaDeck, "sets">;
    // Kata yang sama muncul lebih dari sekali di sumber: ambil yang pertama.
    const seen = new Set<string>();
    const words = raw.words.filter((w) => w.jp && w.id && !seen.has(w.jp) && seen.add(w.jp));
    const sets: KotobaSet[] = [];
    for (let i = 0; i < words.length; i += SET_SIZE) {
      sets.push({ deckId: raw.id, setNo: sets.length + 1, words: words.slice(i, i + SET_SIZE) });
    }
    return { ...raw, words, sets };
  } catch {
    return null;
  }
}

export async function listDecks(): Promise<KotobaDeck[]> {
  let files: string[] = [];
  try {
    files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
  } catch {
    return [];
  }
  return (await Promise.all(files.map(loadDeck))).filter((d): d is KotobaDeck => !!d);
}

export async function getDeck(id: string): Promise<KotobaDeck | undefined> {
  return (await listDecks()).find((d) => d.id === id);
}
