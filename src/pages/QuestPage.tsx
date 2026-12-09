import { Suspense, use, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GlossaryText } from '../components/GlossaryText';
import { LANGS } from '../languages';
import { shuffle } from '../lib/distractors';
import {
  DEFAULT_NAME,
  fill,
  isQuestId,
  partyAt,
  QUESTS,
  type Hero,
  type QuestId,
  type Scene,
} from '../lib/quest';
import { openModal } from '../components/Quiz';
import { track } from '../lib/track';
import { questOf, useProgress, type QuestData } from '../store/progress';
import { NotFoundPage } from './NotFoundPage';

type Mode = 'rogue' | 'normal';
type Run = NonNullable<QuestData[Mode]>;
const MODES: { mode: Mode; label: string; about: string }[] = [
  {
    mode: 'normal',
    label: 'Normal',
    about: 'A wrong choice costs nothing: pick again until you find the way on.',
  },
  {
    mode: 'rogue',
    label: 'Rogue-like',
    about:
      'A wrong choice is your end, and the next run starts at scene 1. Your run is saved, so you can stop and come back.',
  },
];
const runPatch = (mode: Mode, run: Run | null): Partial<QuestData> =>
  mode === 'rogue' ? { rogue: run } : { normal: run };
const same = (s: string) => s;
// Scene pictures: src/assets/art/quest/quest-<quest id>-<scene id>.webp, e.g.
// quest-fantasy-q-001.webp. Odd scenes have theirs on the left, even scenes on the right.
const questArt = import.meta.glob<string>('../assets/art/quest/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** `/quest`: the German text adventures to choose from. */
export function QuestIndexPage() {
  return (
    <div className="stack quest">
      <p className="text-sm">
        <Link to="/">← Home</Link>
      </p>
      <p className="eyebrow">German text adventures · A1–B1</p>
      <h1>Quest</h1>
      <p className="lead">
        Read each scene in German and choose what to do. The language grows from A1 to B1
        as the story goes on. In rogue-like mode one wrong step ends the run.
      </p>
      {Object.entries(QUESTS).map(([id, q], i) => (
        <Link key={id} to={`/quest/${id}`} className="card text-card">
          <span className="text-card__num">{i + 1}</span>
          <span className="text-card__body">
            <strong lang="de">{q.title}</strong>
            <span>{q.blurb}</span>
            <span className="text-sm text-muted">{q.planned} scenes</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** `/quest/:id`: one German text adventure. */
export function QuestPage() {
  const { id } = useParams();
  if (!isQuestId(id)) return <NotFoundPage />;
  return (
    <div className="stack quest">
      <Suspense fallback={<p className="text-muted">Loading the quest…</p>}>
        <Quest key={id} id={id} />
      </Suspense>
    </div>
  );
}

function Quest({ id }: { id: QuestId }) {
  const scenes = use(QUESTS[id].load());
  const [mode, setMode] = useState<Mode | null>(null);
  return mode ? (
    <Play id={id} mode={mode} scenes={scenes} onExit={() => setMode(null)} />
  ) : (
    <Start id={id} scenes={scenes} onPlay={setMode} />
  );
}

function Start({
  id,
  scenes,
  onPlay,
}: {
  id: QuestId;
  scenes: Scene[];
  onPlay: (m: Mode) => void;
}) {
  const { title, blurb, hero: pick } = QUESTS[id];
  const names = pick || DEFAULT_NAME;
  const quest = useProgress((s) => questOf(s, id));
  const updateQuest = useProgress((s) => s.updateQuest);
  const [gender, setGender] = useState<Hero['gender']>('f');
  const [name, setName] = useState('');

  const start = (mode: Mode) => {
    if (quest[mode] && !confirm('Start a new game? The saved run of this mode is lost.'))
      return;
    const hero = { gender, name: name.trim() || names[gender] };
    updateQuest(id, () => runPatch(mode, { scene: 0, ...hero }));
    track('quest_start', { mode });
    onPlay(mode);
  };
  const saved = MODES.filter((m) => quest[m.mode]);
  // Fates are shown with the latest hero's name, or the default one.
  const hero: Hero = quest.rogue ?? { gender, name: names[gender] };
  const fates = quest.graveyard.flatMap((key) => {
    const [id, k] = key.split('/');
    const scene = scenes.find((s) => s.id === id);
    const fate = scene?.options[Number(k)]?.fate;
    return scene && fate ? [{ key, scene, fate }] : [];
  });
  const totalFates = scenes.reduce((n, s) => n + s.options.length - 1, 0);

  return (
    <>
      <p className="text-sm">
        <Link to="/quest">← All quests</Link>
      </p>
      <p className="eyebrow">German text adventure · A1–B1</p>
      <h1 lang="de">{title}</h1>
      <p className="lead">
        {blurb} Read each scene in German and choose what to do. The language grows from
        A1 to B1 as the story goes on.
      </p>

      {saved.length > 0 && (
        <section className="card stack stack--tight">
          <h2>Continue</h2>
          {saved.map(({ mode, label }) => {
            const run = quest[mode]!;
            return (
              <div key={mode} className="row quest__saved">
                <span>
                  <b>{label}</b>: {pick && `${run.name}, `}scene{' '}
                  {Math.min(run.scene + 1, scenes.length)} of {scenes.length}
                </span>
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => onPlay(mode)}
                >
                  Continue
                </button>
              </div>
            );
          })}
        </section>
      )}

      <section className="card stack stack--tight">
        <h2>New game</h2>
        {pick && (
          <>
            <div className="segmented" role="radiogroup" aria-label="Your hero">
              {(['f', 'm'] as const).map((g) => (
                <label key={g}>
                  <input
                    type="radio"
                    name="gender"
                    checked={gender === g}
                    onChange={() => setGender(g)}
                  />
                  {g === 'f' ? 'Woman' : 'Man'}
                </label>
              ))}
            </div>
            <label className="stack stack--tight quest__name">
              Name
              <input
                className="input"
                value={name}
                maxLength={20}
                placeholder={names[gender]}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          </>
        )}
        <div className="level-grid">
          {MODES.map(({ mode, label, about }) => (
            <div key={mode} className="stack stack--tight">
              <button
                type="button"
                className={`button ${mode === 'rogue' ? 'button--secondary' : 'button--primary'}`}
                onClick={() => start(mode)}
              >
                Start {label}
              </button>
              <p className="text-sm text-muted">{about}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card stack stack--tight">
        <h2>Your record</h2>
        <ul className="quest__stats">
          <li>
            Best rogue-like run: <b>{quest.best}</b>{' '}
            {quest.best === 1 ? 'scene' : 'scenes'}
          </li>
          <li>
            Deaths: <b>{quest.deaths}</b>
          </li>
          <li>
            Quests finished: <b>{quest.wins}</b>
          </li>
          <li>
            Wrong choices in normal mode: <b>{quest.mistakes}</b>
          </li>
        </ul>
        <details>
          <summary>
            Graveyard: {fates.length} of {totalFates} fates found
          </summary>
          {fates.length ? (
            <ol className="quest__graves" lang="de">
              {fates.map(({ key, scene, fate }) => (
                <li key={key}>
                  <b>{scene.title}.</b> {fill(fate, hero)}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">
              Every wrong choice in rogue-like mode ends with its own fate. They are
              collected here.
            </p>
          )}
        </details>
      </section>
    </>
  );
}

function Play({
  id,
  mode,
  scenes,
  onExit,
}: {
  id: QuestId;
  mode: Mode;
  scenes: Scene[];
  onExit: () => void;
}) {
  const { planned, hero: pick, won: ending } = QUESTS[id];
  const run = useProgress((s) => questOf(s, id)[mode]);
  const updateQuest = useProgress((s) => s.updateQuest);
  const [fate, setFate] = useState<{ title: string; text: string } | null>(null);
  // The hero who won: the saved run is cleared on a win, but the story stays on the page.
  const [won, setWon] = useState<Hero | null>(null);
  // A new key reshuffles the options, also when a death sends you back to the same scene.
  const [deaths, setDeaths] = useState(0);
  const complete = scenes.length >= planned;

  const back = (
    <p className="text-sm">
      <button type="button" className="link-button" onClick={onExit}>
        ← Quest menu
      </button>
    </p>
  );

  if (fate)
    return (
      <>
        {back}
        <section className="card stack stack--tight quest__death" role="status">
          <p className="eyebrow">{fate.title}</p>
          <p lang="de" className="quest__fate">
            {fate.text}
          </p>
          <h2>Your quest ends here.</h2>
          <p className="text-sm text-muted">
            The next run starts again at scene 1. This fate is now in your graveyard.
          </p>
          <div className="row">
            <button
              type="button"
              className="button button--primary"
              autoFocus
              onClick={() => {
                setFate(null);
                setDeaths((d) => d + 1);
              }}
            >
              Start again
            </button>
          </div>
        </section>
      </>
    );

  if (won)
    return (
      <>
        {back}
        <Story quest={id} scenes={scenes} upTo={scenes.length} hero={won} />
        <section className="card stack stack--tight" role="status" ref={scrollHere}>
          <h2>{ending[0]}</h2>
          <p>{ending[1]}</p>
        </section>
      </>
    );

  if (!run)
    return (
      <>
        {back}
        <section className="card stack stack--tight" role="status">
          <h2>{ending[0]}</h2>
          <p>{ending[1]}</p>
        </section>
      </>
    );

  const i = run.scene;
  const scene = scenes[i];
  if (!scene)
    return (
      <>
        {back}
        <section className="card stack stack--tight" role="status">
          <h2>To be continued</h2>
          <p>
            You have reached the end of the scenes written so far. Your run is saved: when
            new scenes arrive, it goes on from here.
          </p>
        </section>
      </>
    );

  const advance = () => {
    const next = i + 1;
    const end = next >= scenes.length && complete;
    updateQuest(id, (q) => ({
      ...runPatch(mode, end ? null : { ...run, scene: next }),
      ...(mode === 'rogue' && { best: Math.max(q.best, next) }),
      ...(end && { wins: q.wins + 1 }),
    }));
    if (end) {
      setWon(run);
      track('quest_win', { mode });
    }
  };

  const die = (k: number) => {
    const key = `${scene.id}/${k}`;
    updateQuest(id, (q) => ({
      rogue: { ...run, scene: 0 },
      deaths: q.deaths + 1,
      graveyard: q.graveyard.includes(key) ? q.graveyard : [...q.graveyard, key],
    }));
    setFate({ title: scene.title, text: fill(scene.options[k]!.fate ?? '', run) });
    track('quest_death', { scene: i + 1 });
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      {back}
      <div className="row text-sm text-muted">
        <span className="chip">{scene.level}</span>
        <span>
          Scene {i + 1} of {scenes.length}
        </span>
        <span>· {MODES.find((m) => m.mode === mode)!.label}</span>
      </div>
      <h1 className="visually-hidden">Quest</h1>
      <Story quest={id} scenes={scenes} upTo={i} hero={run} />
      <SceneView
        key={`${i}-${deaths}`}
        quest={id}
        scene={scene}
        scenes={scenes}
        index={i}
        hero={run}
        named={!!pick}
        onRight={advance}
        onWrong={(k) =>
          mode === 'rogue'
            ? die(k)
            : updateQuest(id, (q) => ({ mistakes: q.mistakes + 1 }))
        }
      />
    </>
  );
}

/** Scrolls an element into view when it mounts: the newest scene, or the ending. */
function scrollHere(el: HTMLElement | null) {
  el?.scrollIntoView({ block: 'start' });
}

function Body({ quest, scene, hero }: { quest: QuestId; scene: Scene; hero: Hero }) {
  const art = questArt[`../assets/art/quest/quest-${quest}-${scene.id}.webp`];
  const left = Number(scene.id.slice(2)) % 2 === 1;
  return (
    <div className="quest__body">
      {art && <Art src={art} left={left} />}
      <GlossaryText
        text={{ id: scene.id, body: fill(scene.body, hero), glossary: scene.glossary }}
        articles={LANGS.de.articles}
        code="de"
        tr={same}
      />
    </div>
  );
}

/** A small scene picture that opens full size, closed with ×, Escape or a click outside. */
function Art({ src, left }: { src: string; left: boolean }) {
  const [big, setBig] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`quest__art ${left ? 'quest__art--left' : 'quest__art--right'}`}
        aria-label="Enlarge the picture"
        onClick={() => setBig(true)}
      >
        <img src={src} alt="" width={256} height={256} loading="lazy" />
      </button>
      {big && (
        <dialog
          ref={openModal}
          className="art-dialog"
          aria-label="Picture"
          onClose={() => setBig(false)}
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        >
          <div className="art-dialog__frame">
            <img src={src} alt="" />
            <button
              type="button"
              className="art-dialog__close"
              aria-label="Close"
              autoFocus
              onClick={() => setBig(false)}
            >
              ×
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}

/** Scenes before `upTo`, each with the choice that moved the story on. The story is
 *  linear, so the choices made are exactly the right options. */
function Story({
  quest,
  scenes,
  upTo,
  hero,
}: {
  quest: QuestId;
  scenes: Scene[];
  upTo: number;
  hero: Hero;
}) {
  return scenes.slice(0, upTo).map((s) => (
    <div key={s.id} className="stack stack--tight">
      <Body quest={quest} scene={s} hero={hero} />
      <p lang="de" className="quest__chosen">
        → {fill(s.options.find((o) => o.right)!.text, hero)}
      </p>
    </div>
  ));
}

function SceneView({
  quest,
  scene,
  scenes,
  index,
  hero,
  named,
  onRight,
  onWrong,
}: {
  quest: QuestId;
  scene: Scene;
  scenes: Scene[];
  index: number;
  hero: Hero;
  /** The hero is the player's own character, listed first in the party. */
  named: boolean;
  onRight: () => void;
  onWrong: (option: number) => void;
}) {
  const [order] = useState(() => shuffle(scene.options.map((_, k) => k)));
  const [wrong, setWrong] = useState<number[]>([]);
  const { party, fallen, bag } = partyAt(scenes, index);
  const top = useRef<HTMLElement>(null);
  // Scene 1 starts at the top of the page; later scenes bring their text into view.
  useEffect(() => {
    if (index > 0) scrollHere(top.current);
  }, [index]);

  return (
    <article className="stack quest__scene" ref={top}>
      <Body quest={quest} scene={scene} hero={hero} />
      <fieldset className={`card quiz__q${wrong.length ? ' is-wrong' : ''}`}>
        <legend lang="de">{fill(scene.question, hero)}</legend>
        <div className="quiz__choices">
          {order.map((k) => (
            <button
              key={k}
              type="button"
              lang="de"
              className={`quiz__choice practice__choice${wrong.includes(k) ? ' is-picked' : ''}`}
              disabled={wrong.includes(k)}
              onClick={() => {
                if (scene.options[k]!.right) return onRight();
                setWrong([...wrong, k]);
                onWrong(k);
              }}
            >
              {fill(scene.options[k]!.text, hero)}
            </button>
          ))}
        </div>
        {wrong.length > 0 && (
          <p className="quiz__feedback" role="status">
            ✗ Wrong, try again.
          </p>
        )}
      </fieldset>
      <details className="card quest__party">
        <summary>Party and bag</summary>
        <div className="quest__lists" lang="de">
          <p>
            <b lang="en">With you:</b>{' '}
            {(named ? [hero.name, ...party] : party).join(', ')}
          </p>
          {fallen.length > 0 && (
            <p>
              <b lang="en">Fallen:</b> {fallen.join(', ')}
            </p>
          )}
          <p>
            <b lang="en">In your bag:</b> {bag.length ? bag.join(', ') : '–'}
          </p>
        </div>
      </details>
    </article>
  );
}
