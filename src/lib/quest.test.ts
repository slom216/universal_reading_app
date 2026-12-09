import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { LANGS } from '../languages';
import { countWords, findGlossary, glossaryNeedle } from '../content/schema';
import {
  fill,
  partyAt,
  QUEST_OPTIONS,
  QUEST_WORDS,
  sceneSchema,
  type Scene,
} from './quest';

const load = (file: string) =>
  z
    .array(sceneSchema)
    .parse(JSON.parse(readFileSync(`src/content/quest/${file}`, 'utf8')));
const SCENES = load('de.json');
const mia = { gender: 'f', name: 'Mia' } as const;
const words = (s: string) => countWords(fill(s, mia));

describe.each([
  ['fantasy', SCENES, true],
  ['gold', load('gold.json'), false],
  ['festival', load('festival.json'), true],
])('%s quest scenes', (_, SCENES: Scene[], hero: boolean) => {
  it('ids are in order and levels never go down', () => {
    expect(SCENES.map((s) => s.id)).toEqual(
      SCENES.map((_, i) => `q-${String(i + 1).padStart(3, '0')}`),
    );
    const order = SCENES.map((s) => ['A1', 'A2', 'B1'].indexOf(s.level));
    expect(order).toEqual([...order].sort());
  });

  it('bodies fit their level’s word range', () => {
    const off = SCENES.filter((s) => {
      const [lo, hi] = QUEST_WORDS[s.level];
      const n = words(s.body);
      return n < lo || n > hi;
    }).map((s) => `${s.id}: ${words(s.body)}`);
    expect(off).toEqual([]);
  });

  it('options: count per level, one right, a fate for every wrong one', () => {
    const bad = SCENES.filter((s) => {
      const [lo, hi] = QUEST_OPTIONS[s.level];
      const right = s.options.filter((o) => o.right);
      return (
        s.options.length < lo ||
        s.options.length > hi ||
        right.length !== 1 ||
        right[0]!.fate ||
        s.options.some((o) => !o.right && !o.fate)
      );
    }).map((s) => s.id);
    expect(bad).toEqual([]);
  });

  it('every glossary term occurs in the body', () => {
    const missing = SCENES.flatMap((s) =>
      s.glossary
        .filter(
          (g) =>
            findGlossary(fill(s.body, mia), glossaryNeedle(g, LANGS.de.articles)) < 0,
        )
        .map((g) => `${s.id}: ${g.term}`),
    );
    expect(missing).toEqual([]);
  });

  // Without a named hero ("ihr": the whole group decides) there are no tokens at all.
  it(hero ? 'only {name} and {male|female} tokens' : 'no tokens', () => {
    const texts = SCENES.flatMap((s) => [
      s.body,
      s.question,
      ...s.options.flatMap((o) => [o.text, o.fate ?? '']),
    ]);
    expect(texts.filter((t) => /[{}]/.test(hero ? fill(t, mia) : t))).toEqual([]);
  });

  it('nobody leaves or dies before joining, no item is lost before it is found', () => {
    SCENES.forEach((s, i) => {
      const before = partyAt(SCENES, i - 1);
      for (const n of [...(s.leave ?? []), ...(s.dies ?? [])])
        expect(before.party.concat(s.join ?? []), `${s.id} ${n}`).toContain(n);
      for (const item of s.lose ?? [])
        expect(before.bag.concat(s.gain ?? []), `${s.id} ${item}`).toContain(item);
    });
  });
});

describe('quest logic', () => {
  it('fills the name and gendered forms', () => {
    expect(fill('Hallo, {name}, mein {Junge|Mädchen}!', mia)).toBe(
      'Hallo, Mia, mein Mädchen!',
    );
    expect(fill('{Held|Heldin}', { gender: 'm', name: 'Jonas' })).toBe('Held');
  });

  it('replays party and bag', () => {
    const s = (o: object) => ({ ...SCENES[0]!, ...o });
    const scenes = [
      s({ join: ['A', 'B'], gain: ['Brot'] }),
      s({ leave: ['B'], lose: ['Brot'], gain: ['Karte'] }),
      s({ dies: ['A'] }),
    ];
    expect(partyAt(scenes, 1)).toEqual({ party: ['A'], fallen: [], bag: ['Karte'] });
    expect(partyAt(scenes, 2)).toEqual({ party: [], fallen: ['A'], bag: ['Karte'] });
  });
});
