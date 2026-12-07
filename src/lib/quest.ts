import { z } from 'zod';
import type { Level } from '../content/schema';

/** Quest: the German text RPG. Scenes live in src/content/quest/de.json, in story order. */
export const QUEST_PLANNED = 180;

/** Inclusive body word range per level. */
export const QUEST_WORDS: Record<Level, [number, number]> = {
  A1: [60, 100],
  A2: [100, 160],
  B1: [150, 250],
};
/** Inclusive option count per level. */
export const QUEST_OPTIONS: Record<Level, [number, number]> = {
  A1: [3, 5],
  A2: [4, 6],
  B1: [5, 8],
};

const names = z.array(z.string().min(1)).optional();

export const sceneSchema = z.strictObject({
  id: z.string().regex(/^q-\d{3}$/),
  level: z.enum(['A1', 'A2', 'B1']),
  title: z.string().min(1),
  body: z.string().min(1),
  glossary: z
    .array(
      z.strictObject({
        term: z.string().min(1),
        translation: z.string().min(1),
        match: z.string().min(1).optional(),
      }),
    )
    .min(1),
  question: z.string().min(1),
  /** Exactly one is right; every wrong one has its fate (shown in rogue-like mode). */
  options: z.array(
    z.strictObject({
      text: z.string().min(1),
      right: z.literal(true).optional(),
      fate: z.string().min(1).optional(),
    }),
  ),
  /** Party and bag changes, applied when the scene is shown. */
  join: names,
  leave: names,
  dies: names,
  gain: names,
  lose: names,
});
export type Scene = z.infer<typeof sceneSchema>;

export type Hero = { gender: 'm' | 'f'; name: string };
export const DEFAULT_NAME: Record<Hero['gender'], string> = { m: 'Jonas', f: 'Mia' };

/** `{name}` → the hero's name; `{male|female}` → the form for the hero's gender. */
export function fill(text: string, hero: Hero): string {
  return text
    .replaceAll('{name}', hero.name)
    .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m: string, f: string) =>
      hero.gender === 'm' ? m : f,
    );
}

/** Who is with you, who fell, and what you carry, after scenes 0…i. */
export function partyAt(scenes: Scene[], i: number) {
  const party: string[] = [];
  const fallen: string[] = [];
  const bag: string[] = [];
  const drop = (list: string[], gone: string[] = []) =>
    list.splice(0, list.length, ...list.filter((n) => !gone.includes(n)));
  for (const s of scenes.slice(0, i + 1)) {
    party.push(...(s.join ?? []).filter((n) => !party.includes(n)));
    drop(party, s.leave);
    drop(party, s.dies);
    fallen.push(...(s.dies ?? []));
    bag.push(...(s.gain ?? []));
    for (const item of s.lose ?? []) {
      const at = bag.indexOf(item);
      if (at >= 0) bag.splice(at, 1);
    }
  }
  return { party, fallen, bag };
}

// Lazy, so visitors who never play download nothing.
let cache: Promise<Scene[]> | null = null;
export const loadQuest = () =>
  (cache ??= import('../content/quest/de.json').then((m) => m.default as Scene[]));
