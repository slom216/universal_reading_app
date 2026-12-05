# Associations game — design

## Intent

Words stick fastest in context. The game shows 4 clue words that together point to a fifth word,
and the learner picks it from a list. The goal is vocabulary, not necessarily the words in the
reading texts, so the puzzles carry their own word list. The explanation after each answer is the
lesson: it says why the answer fits and why each misleading option does not.

## Goals

- One English master file, `associations.json` in the repo root, next to `1000_phrases_claude.json`:
  180 A1, 270 A2 and 360 B1 puzzles (100/150/200 at launch; 40/60/80 added on 2026-12-04 and again on 2026-12-05).
  Every language is built from it, now and later.
- All 15 languages launch together with the first 10 A1, 15 A2 and 20 B1 puzzles of the master.
- 9 options at A1, 12 at A2 and 15 at B1 (8/12/16 until 2026-12-04): the answer, 3 decoys, and random fillers.

## Non-goals (this release)

- No spaced repetition. Finishing a level shows the score and "Play again", which reshuffles the
  puzzles and draws new fillers. This is a demo.
- No hints or clue reveals.

## Anti-goals

- Translations of clues or options before answering. Clues and options are shown in the target
  language only; English meanings appear on the answer screen.
- Puzzles that only work in English (idioms, puns, sound-alikes, brand names, holidays of one
  culture).
- Filler options that also fit the clues, which would mark a fair answer wrong.

## Approaches

- **A (picked):** I write the master myself, in batches by level, with a checker script. Agents
  then write the 14 language overlays from a shared brief. One voice, consistent decoy rules, no
  duplicate answers.
- B: agents write the master too. Faster, but difficulty and decoy quality drift between agents
  and answers repeat across ranges.
- C: each language holds full puzzles with its own explanations. Explanations get copied 14 times
  and drift from the master.

Order: the master file is written first, in this step. The language overlays and the app screen
come in the next step.

## Master file format

```json
{
  "id": "a1-001",
  "level": "A1",
  "pos": "noun",
  "answer": "winter",
  "clues": ["snow", "cold", "December", "scarf"],
  "why": "Snow, cold days, December and scarves all belong to winter.",
  "decoys": [
    {
      "word": "ice",
      "why": "Ice goes with snow and cold, but not with December or a scarf."
    },
    { "word": "mountain", "why": "..." },
    { "word": "Christmas", "why": "..." }
  ],
  "note": "optional hint for translators, e.g. which sense of a word is meant"
}
```

Rules the checker enforces: ids `a1-001…a1-180`, `a2-001…a2-270`, `b1-001…b1-360`, in order;
4 distinct clues, 3 distinct decoys, none equal to the answer or to each other; every `why`
non-empty; `pos` is noun, verb or adjective, and the decoys share it; each answer is used once
in the whole file.

## Writing rules (my calls)

- **Decoys** each fit 2 or 3 of the 4 clues, never all 4, and the explanation names which.
- **A1:** concrete everyday words, direct links (what you see, where it is, what it is part of).
  **A2:** everyday life more broadly: places, activities, feelings, what something is used for.
  **B1:** more abstract nouns and verbs, cause and effect, work and society, still no idioms.
- Single English words where possible, so each slot has one clear translation.
- The first 10 A1, 15 A2 and 20 B1 puzzles are the launch set: the most universal and the
  easiest to translate, spread over different topics.

## Language files (launch set written 2026-12-02)

- `src/content/associations/<lang>.json` for the 14 non-English languages, keyed by puzzle id in
  master order, currently the 45 launch ids. English uses the master directly.
- Each entry has `answer`, `clues[4]` and `decoys[3]` in the master's slot order. A plain string
  is a direct translation of the master word. An adapted slot is an object: `{word, en}` for the
  answer or a clue (the entry then has its own English `why`), `{word, en?, why}` for a decoy. If
  any clue is adapted, every decoy is an object with its own `why`, because the master decoy
  explanations name the clues.
- Word forms follow each language's glossaries (articles where the glossaries use them, Arabic
  fully vowelled, Chinese without pinyin since the app adds it).
- No clue may hide inside the answer as a compound (Regen/Regenschirm, 山/火山). Word families
  that teach word building (dente/dentista, kirli/kirlilik) may stay, at most one per puzzle.

## The screen (built 2026-12-02)

- Its own section, like the saga (user's call): hub card #5, nav link "Associations",
  `/associations` (language grid) and `/associations/:lang` (A1/A2/B1 buttons, `?level=a2`).
- A round is the level's puzzles shuffled (at most 20); "New round" reshuffles and draws new
  fillers, "Retry the N you missed" comes from the shared `ChoiceRound`.
- Fillers: answers and decoys of other puzzles of the same level and part of speech, never a
  word of the current puzzle (`wrongOptions` in `src/lib/associations.ts`).
- After answering: the answer with its meaning and why, the clues with meanings, a line for a
  picked filler, and all three traps with their explanations.
- Every language plays all 810 puzzles: the first 450 written 2026-12-03, then two batches of 180
  (a1-101+, a2-151+, b1-201+ on 2026-12-04; a1-141+, a2-211+, b1-281+ on 2026-12-05), one agent
  per language each time. b1-339 and b1-340 were first `retire` and `graduate`, which repeated
  b1-101 `retirement` and b1-180 `graduation`; they became `breathe` and `obey`.
- 2026-12-03 master fix: four decoys that repeated a clue or fitted all clues were replaced
  (b1-024 bookshop, b1-026 applause, b1-027 photographer, b1-139 politician).
- `src/lib/associations.test.ts` checks the master and every language file.
