# Quest — design

A German text RPG and the app's sixth exercise, alongside Reading, Phrases, Pronunciation, Saga and
Associations. You play a commoner. A wizard's clumsy apprentice recruits you to gather adventurers,
rescue the captured good wizard, and stop an evil wizard from opening three portals to the demons'
realm. Each scene has a few short German paragraphs and ends with a choice. The language rises from
A1 to A2 to B1 as the story goes on.

## Why
Long, motivating reading practice: one story of about 5 hours in which understanding the text keeps
you alive. Rogue-like mode adds the tension that keeps a learner reading carefully.

## Scope
- **German only.** It gets its own top-level section, "Quest": hub card #6, a nav link and the
  route `/quest`. There is no language grid.
- **Strictly linear.** There is one path and no branches. A wrong choice only ever means failure.
- **Scenes:** 40 A1, 60 A2 and at least 80 B1, about 180 in total.

| Level | Body words | Options |
|-------|-----------:|--------:|
| A1    | 60–100     | 3–5     |
| A2    | 100–160    | 4–6     |
| B1    | 150–250    | 5–8     |

Exactly one option is right. The player can find it through a clue in the text or through common
sense. Every scene ends with a German question, usually „Was machst du?“.

## Modes
The player chooses a mode when starting a new game, and every run starts at scene 1.
- **Rogue-like.** A wrong choice shows that option's German fate text, 1–3 sentences long, and the
  run is over. The next run starts at scene 1 again. The run is saved on the device, so the player
  can resume it after closing the app. The game never reveals the right answer.
- **Normal.** A wrong choice shows only "Wrong, try again". There is no fate text and no reveal.

Options are shuffled on every attempt. Each mode has one save, and "New game" overwrites the save
of that mode.

## Hero
At the start the player picks male or female. The default name is Jonas or Mia, and the player can
change it. The body text uses tokens: `{name}`, and `{Held|Heldin}` for male|female variants.

## Reading help
A glossary only, with about 6–10 entries per scene: tapping a word shows its English meaning. There
is no full translation, because it would give the answers away. Scene bodies are rendered with
`GlossaryText`.

## Extras
- **Graveyard:** every fate the player has seen, keyed `sceneId/optionIndex`, shown with the
  scene title. Only rogue-like mode adds to it.
- **Party panel and inventory:** display only, because choices never depend on them. Each scene
  declares `join`, `leave`, `dies`, `gain` and `lose`. The panels replay these up to the current
  scene, so nothing beyond the scene index has to be saved.
- **Stats:** best rogue-like scene, deaths, finished runs, and mistakes in normal mode.

Stats, saves and the graveyard live in the existing progress store (`src/store/progress.ts`).

## Data
The scenes live in `src/content/quest/de.json`, an array in story order, validated by zod:

```json
{ "id": "q-001", "level": "A1", "title": "Der Zauberlehrling",
  "body": "…\n\n…",
  "glossary": [{ "term": "der Zauberer", "translation": "wizard" }],
  "question": "Was machst du?",
  "options": [{ "text": "…", "right": true }, { "text": "…", "fate": "…" }],
  "join": ["Fridolin"], "gain": ["Karte"] }
```

A content test checks the following:
- ids are sequential and levels are in order
- the counts per level
- body word ranges
- option counts per level
- exactly one right option, and a fate for every wrong one
- every glossary term occurs in the body
- tokens are well formed
- the party is consistent: nobody leaves or dies who has not joined

## Screens
1. **Start:** a new game (mode, gender, name) or "Continue", plus links to the stats and the
   graveyard.
2. **Scene:** level chip, scene number out of the total, title, glossary body, question, shuffled
   options. A drawer holds the party and inventory.
3. **Death** (rogue-like only): the fate text, then "Start again".
4. **Victory:** the ending plus run stats.

The layout is designed for phones first. The UI text is in English, like the rest of the app.

## Story
`QUEST_STORY.md` (gitignored) holds the story. The arc:
- **A1 + A2:** the gathering journey. The party grows and changes. It ends when the good wizard is
  rescued from his captors.
- **B1:** all three portals and the final battle. The evil wizard was tricked by the demons, and
  he is redeemed: he helps close the third portal.

The tone is light, about 30/100 on the silliness scale, and a few companions die meaningfully in
B1. Many peoples appear, both friendly and hostile.

## Not now
- Other languages
- Illustrations and audio
- Starting at a later level
- Choices that depend on items or party members

## Workflow
I write every scene myself in batches of about 10 and run the checker after each batch. The scene
outline comes only after the story summary is approved.
