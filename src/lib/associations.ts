import type { Level } from '../content/schema';
import type { LangId } from '../languages';
import { shuffle } from './distractors';

/** One puzzle of the English master, `associations.json` in the repo root. */
export type MasterPuzzle = {
  id: string;
  level: Level;
  pos: string;
  answer: string;
  clues: string[];
  why: string;
  decoys: { word: string; why: string }[];
  note?: string;
};

/** A slot of a language file: a plain translation of the master word, or an adapted word
 *  with its own English meaning (and, for a decoy, its own explanation). */
export type Slot = string | { word: string; en?: string; why?: string };
export type LangEntry = { answer: Slot; clues: Slot[]; decoys: Slot[]; why?: string };

export type Word = { word: string; en: string };
export type Puzzle = {
  id: string;
  level: Level;
  pos: string;
  answer: Word;
  clues: Word[];
  why: string;
  decoys: (Word & { why: string })[];
};

/** Options shown per level: the answer, its 3 decoys, the rest random fillers. */
export const OPTIONS: Record<Level, number> = { A1: 9, A2: 12, B1: 15 };

const word = (s: Slot, en: string): Word =>
  typeof s === 'string' ? { word: s, en } : { word: s.word, en: s.en ?? en };

/** A language's puzzles: the master puzzles its file has, in master order. English (no
 *  file) plays the master itself. */
export function mergePuzzles(
  master: MasterPuzzle[],
  file: Record<string, LangEntry> | null,
): Puzzle[] {
  return master.flatMap((m) => {
    const e: LangEntry | undefined = file
      ? file[m.id]
      : { answer: m.answer, clues: m.clues, decoys: m.decoys.map((d) => d.word) };
    if (!e) return [];
    return {
      id: m.id,
      level: m.level,
      pos: m.pos,
      answer: word(e.answer, m.answer),
      clues: e.clues.map((c, i) => word(c, m.clues[i]!)),
      why: e.why ?? m.why,
      decoys: e.decoys.map((d, i) => ({
        ...word(d, m.decoys[i]!.word),
        why: (typeof d === 'object' && d.why) || m.decoys[i]!.why,
      })),
    };
  });
}

/** The wrong options for a puzzle: its 3 decoys, then random fillers up to the level's
 *  option count. Fillers are answers and decoys of other puzzles of the same level and
 *  part of speech, so none stands out by its form; none is a word of this puzzle. */
export function wrongOptions(p: Puzzle, all: Puzzle[]): string[] {
  const own = new Set([p.answer, ...p.clues, ...p.decoys].map((w) => w.word));
  const pool = all
    .filter((q) => q.level === p.level && q.pos === p.pos && q.id !== p.id)
    .flatMap((q) => [q.answer, ...q.decoys].map((w) => w.word))
    .filter((w) => !own.has(w));
  const fillers = shuffle([...new Set(pool)]).slice(0, OPTIONS[p.level] - 4);
  return [...p.decoys.map((d) => d.word), ...fillers];
}

// Lazy, so visitors who never play download nothing.
const master = () =>
  import('../../associations.json').then((m) => m.default as MasterPuzzle[]);
const files = import.meta.glob<Record<string, LangEntry>>(
  '../content/associations/*.json',
  {
    import: 'default',
  },
);
const cache = new Map<LangId, Promise<Puzzle[]>>();

export function loadPuzzles(lang: LangId): Promise<Puzzle[]> {
  let p = cache.get(lang);
  if (!p) {
    const file = files[`../content/associations/${lang}.json`];
    p = Promise.all([master(), file?.() ?? null]).then(([m, f]) =>
      lang === 'en' ? mergePuzzles(m, null) : f ? mergePuzzles(m, f) : [],
    );
    cache.set(lang, p);
  }
  return p;
}
