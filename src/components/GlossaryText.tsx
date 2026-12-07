import { Fragment, useState, type ReactNode } from 'react';
import { findGlossary, glossaryNeedle, type ReadingText } from '../content/schema';
import { ReadingRuler } from './ReadingRuler';

type Hit = { start: number; end: number; entry: ReadingText['glossary'][number] };

/** Marks the first occurrence of each glossary entry; later overlapping hits are dropped. */
function paragraphHits(
  paragraphs: string[],
  glossary: ReadingText['glossary'],
  articles: RegExp | null,
): Hit[][] {
  const used = new Set<number>();
  return paragraphs.map((p) => {
    const hits: Hit[] = [];
    glossary.forEach((entry, i) => {
      if (used.has(i)) return;
      const needle = glossaryNeedle(entry, articles);
      const start = findGlossary(p, needle);
      if (start < 0) return;
      const end = start + needle.length;
      if (hits.some((h) => start < h.end && end > h.start)) return;
      used.add(i);
      hits.push({ start, end, entry });
    });
    return hits.sort((a, b) => a.start - b.start);
  });
}

/** Matching runs on the stored (Latin) text; `tr` converts each slice afterwards, so a
 *  script change that alters lengths never moves a highlight. */
export function GlossaryText({
  text,
  articles,
  code,
  tr,
  rt = tr,
  ruler = false,
  art = [],
  translation,
}: {
  text: Pick<ReadingText, 'id' | 'body' | 'glossary'>;
  articles: RegExp | null;
  code: string;
  tr: (s: string) => string;
  /** `tr` with the pronunciation guide as ruby. */
  rt?: (s: string) => ReactNode;
  /** Shows the line-by-line reading ruler. */
  ruler?: boolean;
  /** Illustrations spread evenly between the paragraphs. */
  art?: string[];
  /** English, paragraph for paragraph: each German paragraph gets its English one beside it. */
  translation?: string | undefined;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const paragraphs = text.body.split(/\n\n+/);
  const hits = paragraphHits(paragraphs, text.glossary, articles);
  const english = translation?.split(/\n\n+/);
  // Paragraph index each illustration follows; by fraction, since languages split dialogue differently.
  const artAfter = art.map(
    (_, j) => Math.round(((j + 1) * paragraphs.length) / (art.length + 1)) - 1,
  );

  return (
    <div
      className={english ? 'reading reading--parallel' : 'reading'}
      lang={code}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(null)}
    >
      {/* key: a new text starts the ruler on its first line again */}
      {ruler && <ReadingRuler key={text.id} />}
      {paragraphs.map((p, pi) => {
        const parts: ReactNode[] = [];
        let pos = 0;
        for (const h of hits[pi] ?? []) {
          const key = `${pi}-${h.start}`;
          const isOpen = open === key;
          parts.push(rt(p.slice(pos, h.start)));
          parts.push(
            <span className="gloss" key={key}>
              <button
                type="button"
                className="gloss__word"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : key)}
              >
                {rt(p.slice(h.start, h.end))}
              </button>
              {isOpen && (
                <span className="gloss__tip" role="status">
                  <strong>{tr(h.entry.term)}</strong> —{' '}
                  <span lang="en">{h.entry.translation}</span>
                </span>
              )}
            </span>,
          );
          pos = h.end;
        }
        parts.push(rt(p.slice(pos)));
        const img = art[artAfter.indexOf(pi)];
        return (
          <Fragment key={pi}>
            <p style={{ whiteSpace: 'pre-line' }}>{parts}</p>
            {english && (
              <p className="reading__en" lang="en" style={{ whiteSpace: 'pre-line' }}>
                {english[pi]}
              </p>
            )}
            {img && (
              <img
                className="reader__art"
                src={img}
                alt=""
                width={1200}
                height={800}
                loading="lazy"
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
