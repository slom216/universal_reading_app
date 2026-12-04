import { use, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChoiceRound } from '../components/ChoiceRound';
import { RomanizeToggle, ScriptToggle } from '../components/ScriptToggle';
import { LEVELS, type Level } from '../content/schema';
import { LANG_IDS, LANGS } from '../languages';
import {
  loadPuzzles,
  OPTIONS,
  wrongOptions,
  type Puzzle,
  type Word,
} from '../lib/associations';
import { shuffle } from '../lib/distractors';
import { track } from '../lib/track';
import { useLang } from '../lib/useLang';
import { ROUND } from '../lib/words';
import { useProgress } from '../store/progress';

const INTRO =
  'Four words point to a fifth. Pick it from the list: three of the options are traps that fit some of the clues, but only one fits them all. After each answer you see what every word means and why.';

/** `/associations`: the word game's section page. Pick a language. */
export function AssociationsIndexPage() {
  return (
    <div className="stack">
      <p className="text-sm">
        <Link to="/">← Home</Link>
      </p>
      <p className="eyebrow">Word game · A1–B1</p>
      <h1>Associations</h1>
      <p className="lead">{INTRO}</p>
      <div className="lang-grid">
        {LANG_IDS.map((id) => (
          <article key={id} className="card level-card">
            <span className="chip">{id.toUpperCase()}</span>
            <h2 lang={LANGS[id].code}>{LANGS[id].native}</h2>
            <div className="level-card__actions">
              <Link className="button button--primary" to={`/associations/${id}`}>
                Play in {LANGS[id].name}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/** `/associations/:lang`: rounds of one level's puzzles. */
export function AssociationsPage() {
  const { lang } = useLang();
  const all = use(loadPuzzles(lang.id));
  const [params, setParams] = useSearchParams();
  const level = LEVELS.find((l) => l.toLowerCase() === params.get('level')) ?? 'A1';
  const count = (l: Level) => all.filter((p) => p.level === l).length;

  return (
    <div className="stack reader assoc">
      <p className="text-sm">
        <Link to="/associations">← Associations</Link>
      </p>
      <h1>{lang.name}: associations</h1>
      <p className="lead">{INTRO}</p>
      <div className="row" role="group" aria-label="Level">
        {LEVELS.map((l) => (
          <button
            key={l}
            type="button"
            className={`button ${l === level ? 'button--primary' : 'button--ghost'}`}
            aria-pressed={l === level}
            onClick={() => setParams({ level: l.toLowerCase() }, { replace: true })}
          >
            {l} · {OPTIONS[l]} options
          </button>
        ))}
      </div>
      {count(level) ? (
        <>
          <div className="phrase-tools">
            <ScriptToggle id={lang.id} />
            <RomanizeToggle id={lang.id} />
          </div>
          {/* A new level starts a new round. */}
          <Round key={level} level={level} all={all} />
        </>
      ) : (
        <p className="card" role="status">
          No {level} puzzles in {lang.name} yet.
        </p>
      )}
    </div>
  );
}

function Round({ level, all }: { level: Level; all: Puzzle[] }) {
  const { lang, code, rt } = useLang();
  const practiced = useProgress((s) => s.practiced);
  const newDraw = (n: number) => ({
    n,
    items: shuffle(all.filter((p) => p.level === level)).slice(0, ROUND),
  });
  const [draw, setDraw] = useState(() => newDraw(0));
  // English meanings of every word, for fillers (they belong to other puzzles).
  const meaning = useMemo(
    () =>
      new Map(
        all.flatMap((p) =>
          [p.answer, ...p.clues, ...p.decoys].map((w) => [w.word, w.en]),
        ),
      ),
    [all],
  );
  const showEn = lang.id !== 'en';
  const gloss = (w: Word) => (
    <>
      <b lang={code}>{rt(w.word)}</b>
      {showEn && <span className="text-muted"> · {w.en}</span>}
    </>
  );

  return (
    <ChoiceRound
      key={draw.n}
      items={draw.items}
      label="puzzle"
      prompt={(p) => (
        <span className="assoc__prompt">
          <span className="text-sm text-muted">Which word do these four point to?</span>
          <span className="assoc__clues">
            {p.clues.map((c) => (
              <span key={c.word} className="chip chip--soft" lang={code}>
                {rt(c.word)}
              </span>
            ))}
          </span>
        </span>
      )}
      answer={(p) => p.answer.word}
      options={(p) => wrongOptions(p, all)}
      renderOption={(o) => rt(o)}
      optionLang={code}
      explain={(p, picked) => {
        const trap = p.decoys.some((d) => d.word === picked);
        return (
          <div className="assoc__explain stack stack--tight">
            <p>
              {gloss(p.answer)}. {p.why}
            </p>
            {showEn && (
              <p className="text-sm">
                Clues:{' '}
                {p.clues.map((c, i) => (
                  <span key={c.word}>
                    {i > 0 && ', '}
                    {gloss(c)}
                  </span>
                ))}
              </p>
            )}
            {picked !== p.answer.word && !trap && (
              <p>
                {gloss({ word: picked, en: meaning.get(picked) ?? '' })} has nothing to do
                with these clues.
              </p>
            )}
            <p className="text-sm text-muted">The traps:</p>
            <ul className="assoc__traps">
              {p.decoys.map((d) => (
                <li key={d.word} className={d.word === picked ? 'is-picked' : undefined}>
                  {gloss(d)}. {d.why}
                </li>
              ))}
            </ul>
          </div>
        );
      }}
      onFinish={(score) => {
        practiced();
        track('associations_complete', {
          reading_language: lang.id,
          level,
          score: Math.round(score * 100),
        });
      }}
      exit={{ to: '/associations', label: 'Other languages' }}
      onRestart={() => setDraw((d) => newDraw(d.n + 1))}
    />
  );
}
