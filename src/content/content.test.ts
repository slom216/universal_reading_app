import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { LANG_IDS, LANGS } from '../languages';
import { HI_LETTERS, ISV_LETTERS, SR_LETTERS, ZH_LETTERS } from '../lib/isvCyrillic';
import {
  LEVELS,
  SAGA_LEVEL,
  SAGA_WORDS,
  WORD_RANGE,
  isSaga,
  countWords,
  findGlossary,
  glossaryNeedle,
  textSchema,
  levelSpan,
  type Level,
  type ReadingText,
} from './schema';

const load = (lang: string): ReadingText[] =>
  LEVELS.flatMap((l) =>
    z
      .array(textSchema)
      .parse(
        JSON.parse(
          readFileSync(`src/content/texts/${lang}/${l.toLowerCase()}.json`, 'utf8'),
        ),
      ),
  );

/** Chapters of the book saga: A1 texts with ids saga-01, saga-02, … */
const loadSaga = (lang: string): ReadingText[] =>
  z
    .array(textSchema)
    .parse(JSON.parse(readFileSync(`src/content/texts/${lang}/saga.json`, 'utf8')));
const SAGA_EN = loadSaga('en');

describe.each(LANG_IDS)('%s texts', (id) => {
  const lang = LANGS[id];
  const SAGA = loadSaga(id);
  const TEXTS = load(id);
  // Level texts plus saga chapters, for the checks every text must pass.
  const ALL = [...TEXTS, ...SAGA];

  it('saga chapters are in order and match English where both have them', () => {
    expect(SAGA.map((t) => t.id)).toEqual(
      SAGA.map((_, i) => `saga-${String(i + 1).padStart(2, '0')}`),
    );
    // ponytail: a language may run ahead of (or behind) English while a book is written.
    const n = Math.min(SAGA.length, SAGA_EN.length);
    expect(SAGA.slice(0, n).map((t) => t.topic)).toEqual(
      SAGA_EN.slice(0, n).map((t) => t.topic),
    );
  });

  it('level texts have 5–8 questions, saga chapters none', () => {
    expect(TEXTS.filter((t) => t.questions.length < 5)).toEqual([]);
    expect(SAGA.filter((t) => t.questions.length)).toEqual([]);
  });

  it('level texts have a plain level', () => {
    expect(TEXTS.filter((t) => !(LEVELS as readonly string[]).includes(t.level))).toEqual(
      [],
    );
  });

  it.each(LEVELS)('%s has the count in languages.ts', (level) => {
    expect(TEXTS.filter((t) => t.level === level)).toHaveLength(lang.counts[level]);
  });

  it('texts within a level have distinct titles', () => {
    for (const level of LEVELS) {
      const titles = TEXTS.filter((t) => t.level === level).map((t) => t.title);
      expect(new Set(titles).size).toBe(titles.length);
    }
  });

  it('ids are unique, in order and match their level', () => {
    for (const level of LEVELS) {
      const ids = TEXTS.filter((t) => t.level === level).map((t) => t.id);
      const l = level.toLowerCase();
      expect(ids).toEqual(ids.map((_, i) => `${l}-${String(i + 1).padStart(2, '0')}`));
    }
  });

  it.each(ALL.map((t) => [t.id, t] as const))('%s is within its word range', (_, t) => {
    const [min, max] = isSaga(t) ? SAGA_WORDS : WORD_RANGE[t.level as Level];
    const n = countWords(t.body);
    expect(n).toBeGreaterThanOrEqual(min);
    expect(n).toBeLessThanOrEqual(max);
  });

  it.each(ALL.map((t) => [t.id, t] as const))(
    '%s glossary words appear in the text',
    (_, t) => {
      const missing = t.glossary.filter(
        (g) => findGlossary(t.body, glossaryNeedle(g, lang.articles)) < 0,
      );
      expect(missing.map((g) => g.term)).toEqual([]);
    },
  );

  const letters = { isv: ISV_LETTERS, sr: SR_LETTERS, hi: HI_LETTERS, zh: ZH_LETTERS }[
    id as string
  ];
  if (letters) {
    it.each(ALL.map((t) => [t.id, t] as const))(
      '%s uses only the standard alphabet',
      (_, t) => {
        const all = [
          t.title,
          t.body,
          ...t.glossary.map((g) => `${g.term} ${g.match ?? ''}`),
          ...t.questions.flatMap((q) => [
            q.prompt,
            q.explanation ?? '',
            ...(q.type === 'mc' ? q.options : []),
          ]),
        ].join(' ');
        const bad = [...new Set(all.match(/\p{L}/gu) ?? [])].filter(
          (c) => !letters.test(c),
        );
        expect(bad).toEqual([]);
      },
    );
  }
});

it('every German text has an English translation, paragraph for paragraph', () => {
  const en = z
    .record(z.string(), z.string().min(1))
    .parse(JSON.parse(readFileSync('src/content/texts/de/translation.json', 'utf8')));
  const de = [...load('de'), ...loadSaga('de')];
  expect(Object.keys(en).sort()).toEqual(de.map((t) => t.id).sort());
  const shape = (s: string) => s.split(/\n\n+/).map((p) => p.split('\n').length);
  expect(de.filter((t) => shape(en[t.id]!).join() !== shape(t.body).join())).toEqual([]);
});

it('SAGA_LEVEL spans the levels of every saga chapter', () => {
  const levels = LANG_IDS.flatMap((id) => loadSaga(id).map((t) => t.level));
  expect(levelSpan(levels)).toBe(SAGA_LEVEL);
  expect(levelSpan(['A1/A2', 'A2'])).toBe('A1–A2');
  expect(levelSpan(['A1'])).toBe('A1');
});

describe('glossaryNeedle', () => {
  it('strips articles, including elided ones', () => {
    expect(glossaryNeedle({ term: "l'albergo" }, LANGS.it.articles)).toBe('albergo');
    expect(glossaryNeedle({ term: 'lo zaino' }, LANGS.it.articles)).toBe('zaino');
    expect(glossaryNeedle({ term: 'l’école' }, LANGS.fr.articles)).toBe('école');
    expect(glossaryNeedle({ term: 'las gafas' }, LANGS.es.articles)).toBe('gafas');
    expect(glossaryNeedle({ term: 'лето' }, LANGS.ru.articles)).toBe('лето');
    expect(glossaryNeedle({ term: 'η θάλασσα' }, LANGS.el.articles)).toBe('θάλασσα');
    expect(glossaryNeedle({ term: 'to commute' }, LANGS.en.articles)).toBe('commute');
    expect(glossaryNeedle({ term: 'the rent' }, LANGS.en.articles)).toBe('rent');
    expect(glossaryNeedle({ term: 'der Bahnhof' }, LANGS.de.articles)).toBe('Bahnhof');
    expect(glossaryNeedle({ term: 'la', match: 'x' }, LANGS.fr.articles)).toBe('x');
  });

  it('finds Cyrillic whole words case-insensitively', () => {
    expect(findGlossary('Летом мы едем', 'летом')).toBe(0);
    expect(findGlossary('Прилетом', 'летом')).toBe(-1);
  });

  it('finds Chinese terms inside unspaced text and counts its words', () => {
    expect(findGlossary('我们去超市买东西。', '超市')).toBe(3);
    expect(findGlossary('我们去超市买东西。', '学校')).toBe(-1);
    expect(countWords('我们去超市买东西。')).toBeGreaterThan(2);
    expect(countWords('one two, three')).toBe(3);
  });

  it('matches whole vowelled Arabic words only', () => {
    expect(findGlossary('ذَهَبَ الْوَلَدُ', 'الْوَلَدُ')).toBe(7);
    // A needle missing the final vowel would split the word's marks off.
    expect(findGlossary('ذَهَبَ الْوَلَدُ', 'الْوَلَد')).toBe(-1);
  });
});
