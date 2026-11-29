import { z } from 'zod';
import type { LangId } from '../languages';
import { LEVELS, textSchema, type ReadingText } from './schema';

// One lazy chunk per language (grouped in vite.config.ts), so a visitor only downloads
// the languages they open.
const files = import.meta.glob<{ default: unknown }>('./texts/*/*.json');

const cache = new Map<LangId, Promise<ReadingText[]>>();

export function loadTexts(lang: LangId): Promise<ReadingText[]> {
  let p = cache.get(lang);
  if (!p) {
    // German also has texts/de/translation.json: { id: English body }.
    const translation = files[`./texts/${lang}/translation.json`];
    p = Promise.all([
      translation?.(),
      ...[...LEVELS.map((l) => l.toLowerCase()), 'saga'].map((f) =>
        files[`./texts/${lang}/${f}.json`]!(),
      ),
    ]).then(([tl, ...mods]) => {
      const en = (tl?.default ?? {}) as Record<string, string>;
      return z
        .array(textSchema)
        .parse(mods.flatMap((m) => m!.default as { id: string }[]))
        .map((t) => (en[t.id] ? { ...t, translation: en[t.id] } : t));
    });
    cache.set(lang, p);
  }
  return p;
}
