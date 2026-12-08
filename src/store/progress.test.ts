import { useProgress } from './progress';

test('openedText moves a language to the front of recentLangs', () => {
  const { openedText } = useProgress.getState();
  openedText('fr');
  openedText('ru');
  openedText('fr');
  expect(useProgress.getState().recentLangs).toEqual(['fr', 'ru']);
});

test('reviewed moves a word up a box when right and back to the first when wrong', () => {
  const { reviewed } = useProgress.getState();
  const now = new Date(2026, 10, 8);
  reviewed('es/el piso', true, now);
  reviewed('es/el piso', true, now);
  expect(useProgress.getState().words['es/el piso']).toEqual({
    box: 2,
    due: '2026-11-11',
  });
  reviewed('es/el piso', false, now);
  expect(useProgress.getState().words['es/el piso']).toEqual({
    box: 0,
    due: '2026-11-08',
  });
});

test('each quest keeps its own save; the first one stays in the old `quest` field', () => {
  const { updateQuest } = useProgress.getState();
  updateQuest('fantasy', () => ({ deaths: 2 }));
  updateQuest('gold', (q) => ({ deaths: q.deaths + 1 }));
  const s = useProgress.getState();
  expect(s.quest.deaths).toBe(2);
  expect(s.quests.gold?.deaths).toBe(1);
});
