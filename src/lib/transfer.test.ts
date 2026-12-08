import { exportProgress, importProgress } from './transfer';
import type { ProgressData } from '../store/progress';

const data: ProgressData = {
  results: {
    'it/a1-01': {
      bestScore: 1,
      lastScore: 0.75,
      attempts: 2,
      completedAt: '2026-09-23T10:00:00.000Z',
    },
  },
  activity: { '2026-09-23': 2 },
  words: { 'it/il piso': { box: 2, due: '2026-09-26' } },
  settings: {
    theme: 'dark',
    fontSize: 'l',
    isvScript: 'cyrillic',
    arHarakat: 'off',
    srScript: 'latin',
    romanize: ['zh', 'el'],
    split: true,
    ruler: true,
    dyslexic: true,
    parallel: false,
    lastLang: 'ru',
  },
  recentLangs: ['ru', 'it'],
  quest: {
    rogue: { scene: 12, gender: 'f', name: 'Mia' },
    normal: null,
    best: 12,
    deaths: 3,
    wins: 0,
    mistakes: 1,
    graveyard: ['q-005/1'],
  },
  quests: {
    gold: {
      rogue: null,
      normal: { scene: 3, gender: 'f', name: 'Klara' },
      best: 0,
      deaths: 0,
      wins: 0,
      mistakes: 2,
      graveyard: [],
    },
  },
};

describe('progress transfer', () => {
  it('round-trips an export', () => {
    expect(importProgress(exportProgress(data))).toEqual(data);
  });

  it('rejects files that are not exports', () => {
    expect(() => importProgress('not json')).toThrow(/valid JSON/);
    expect(() => importProgress('{"results": 5}')).toThrow(/not a DeuLern Polyglot/);
  });
});
