import { readdirSync, readFileSync } from 'node:fs';
import { LANG_IDS } from '../languages';
import {
  mergePuzzles,
  OPTIONS,
  wrongOptions,
  type LangEntry,
  type MasterPuzzle,
} from './associations';

const master = JSON.parse(readFileSync('associations.json', 'utf8')) as MasterPuzzle[];
const DIR = 'src/content/associations';
const files = Object.fromEntries(
  readdirSync(DIR).map((f) => [
    f.replace('.json', ''),
    JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Record<string, LangEntry>,
  ]),
);

describe('associations master', () => {
  it('has 180 A1, 270 A2 and 360 B1 puzzles with unique answers', () => {
    const count = (l: string) => master.filter((p) => p.level === l).length;
    expect([count('A1'), count('A2'), count('B1')]).toEqual([180, 270, 360]);
    const answers = master.map((p) => p.answer.toLowerCase());
    expect(new Set(answers).size).toBe(answers.length);
  });

  it.each(master)('$id has 4 clues, 3 decoys and no repeated word', (p) => {
    expect(p.clues).toHaveLength(4);
    expect(p.decoys).toHaveLength(3);
    const words = [p.answer, ...p.clues, ...p.decoys.map((d) => d.word)];
    expect(new Set(words.map((w) => w.toLowerCase())).size).toBe(8);
  });
});

describe.each(Object.keys(files))('associations %s', (lang) => {
  const file = files[lang]!;
  const ids = master.map((p) => p.id);

  it('is a reading language with ids in master order', () => {
    expect(LANG_IDS).toContain(lang);
    const keys = Object.keys(file);
    expect(keys).toEqual(ids.filter((id) => id in file));
  });

  it('has complete slots, and an own why wherever a clue or the answer changed', () => {
    for (const [id, e] of Object.entries(file)) {
      expect([id, e.clues.length, e.decoys.length]).toEqual([id, 4, 3]);
      const core = [e.answer, ...e.clues].filter((s) => typeof s === 'object');
      for (const s of core)
        expect([id, typeof s === 'object' && !!s.en]).toEqual([id, true]);
      expect([id, !!e.why]).toEqual([id, core.length > 0]);
      if (e.clues.some((s) => typeof s === 'object'))
        for (const d of e.decoys)
          expect([id, typeof d === 'object' && !!d.why]).toEqual([id, true]);
    }
  });

  it('never repeats a word inside a puzzle', () => {
    for (const p of mergePuzzles(master, file)) {
      const words = [p.answer, ...p.clues, ...p.decoys].map((w) => w.word.toLowerCase());
      expect([p.id, new Set(words).size]).toEqual([p.id, 8]);
    }
  });
});

describe('wrongOptions', () => {
  it('gives the 3 decoys plus fillers up to the level count, never the answer', () => {
    for (const lang of ['en', ...Object.keys(files)]) {
      const all = mergePuzzles(master, lang === 'en' ? null : files[lang]!);
      for (const p of all) {
        const wrong = wrongOptions(p, all);
        expect(new Set(wrong).size).toBe(wrong.length);
        expect(wrong).not.toContain(p.answer.word);
        expect(wrong.slice(0, 3)).toEqual(p.decoys.map((d) => d.word));
        expect([lang, p.id, wrong.length + 1]).toEqual([lang, p.id, OPTIONS[p.level]]);
      }
    }
  });
});
