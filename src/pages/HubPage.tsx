import { Link } from 'react-router-dom';
import { SAGA_LEVEL, SAGA_TITLE, SAGA_WORDS } from '../content/schema';
import { LANG_IDS, LANGS } from '../languages';
import heroArt from '../assets/art/hero-reading.webp';
import artA1 from '../assets/art/level-a1-family.webp';
import artA2 from '../assets/art/level-a2-travel.webp';
import artB1 from '../assets/art/level-b1-city.webp';

const SECTIONS = [
  {
    to: '/reading',
    art: { src: artA2, width: 404, height: 167 },
    chip: 'A1–B1',
    title: 'Reading',
    blurb:
      'Graded texts set where the language is spoken, with a glossary and a short quiz after each one.',
    meta: '300 texts per language',
    cta: 'Start reading',
  },
  {
    to: '/phrases',
    art: { src: artA1, width: 410, height: 167 },
    chip: 'Phrasebook',
    title: 'Everyday phrases',
    blurb:
      'The 1000 phrases you need most, from “Hello” to “Good luck with everything”, ordered by how useful they are.',
    meta: '1000 phrases per language',
    cta: 'Learn phrases',
  },
  {
    to: '/pronunciation',
    art: { src: artB1, width: 410, height: 161 },
    chip: 'Sounds',
    title: 'Pronunciation',
    blurb:
      'How each language sounds, rule by rule, with example words and an English-style respelling.',
    meta: 'Rules for every language',
    cta: 'Learn the sounds',
  },
  {
    to: '/saga',
    art: { src: heroArt, width: 743, height: 371 },
    chip: `Book saga · ${SAGA_LEVEL}`,
    title: SAGA_TITLE,
    blurb:
      'An orphan boy at a medieval monastery, and the long road ahead of him. One story for beginners, told chapter by chapter.',
    meta: `${SAGA_WORDS[0]}–${SAGA_WORDS[1]} words per chapter, in every language`,
    cta: 'Start the story',
  },
  {
    to: '/associations',
    art: { src: artA2, width: 404, height: 167 },
    chip: 'Word game · A1–B1',
    title: 'Associations',
    blurb:
      'Four words point to a fifth: find it among the traps. After each answer you see what every word means and how they connect.',
    meta: '9 to 15 options, more as the level rises',
    cta: 'Play',
  },
  {
    to: '/quest',
    art: { src: artB1, width: 410, height: 161 },
    chip: 'German adventure · A1–B1',
    title: 'Quest',
    blurb:
      'Demon portals in a fantasy land, lost Inca gold in 1953 Peru, or a charity festival in Mexico City. Read each scene in German and choose well: in rogue-like mode one wrong step ends the run.',
    meta: 'German only · three long adventures',
    cta: 'Choose a quest',
  },
];

export function HubPage() {
  return (
    <div className="stack">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Fifteen languages, A1 to B1</p>
          <h1>
            Free graded reading{' '}
            <span className="hero__accent">and everyday language practice.</span>
          </h1>
          <p className="lead">
            {LANG_IDS.map((id) => LANGS[id].name).join(', ')}. Read graded stories, follow
            one long story chapter by chapter, or start with the phrases you will use on
            your first day.
          </p>
        </div>
        <img className="hero__art" src={heroArt} alt="" width={743} height={371} />
      </section>

      <div className="level-grid level-grid--pairs">
        {SECTIONS.map((s) => (
          <article key={s.to} className="card level-card">
            <div className="level-card__frame">
              <img
                className="level-card__art"
                src={s.art.src}
                alt=""
                width={s.art.width}
                height={s.art.height}
              />
            </div>
            <span className="chip">{s.chip}</span>
            <h2>{s.title}</h2>
            <p className="level-card__blurb">{s.blurb}</p>
            <p className="level-card__meta">{s.meta}</p>
            <div className="level-card__actions">
              <Link className="button button--primary" to={s.to}>
                {s.cta}
              </Link>
            </div>
          </article>
        ))}
      </div>

      {/* Taken from the first German A1 text, “Hallo, ich bin Lena”. */}
      <section className="stack stack--tight" aria-labelledby="cycle-heading">
        <p className="eyebrow">One word, one text</p>
        <h2 id="cycle-heading">How it works</h2>
        <ol className="level-grid cycle">
          <li className="card stack stack--tight">
            <span className="chip">1 · Read</span>
            <p lang="de">
              Ich bin 24 Jahre alt und komme aus{' '}
              <span className="gloss__word">Österreich</span>.
            </p>
            <p className="text-sm text-muted">
              Tap an underlined word to see its meaning: Österreich = Austria.
            </p>
          </li>
          <li className="card stack stack--tight">
            <span className="chip">2 · Check</span>
            <p lang="de">
              <b>Woher kommt Lena?</b>
              <br />
              <span className="cycle__answer">✓ Aus Österreich</span>
            </p>
            <p className="text-sm text-muted">
              A few questions after each text show what you understood.
            </p>
          </li>
          <li className="card stack stack--tight">
            <span className="chip">3 · Review</span>
            <p>
              <b lang="de">Österreich</b> → Austria
            </p>
            <p className="text-sm text-muted">
              The word comes back in your review the next day, then less and less often
              until it sticks.
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}
