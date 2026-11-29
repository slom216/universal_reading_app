import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReadingText } from '../content/schema';
import { LANGS } from '../languages';
import { LangCtx } from '../lib/useLang';
import { ReaderPage } from './ReaderPage';

const text = (id: string): ReadingText => ({
  id,
  level: 'A1',
  title: `Testo ${id}`,
  topic: 'Test',
  body: 'Ciao! Mi chiamo Giulia.',
  glossary: [],
  questions: [],
});

const renderReader = (id: string) =>
  render(
    <LangCtx
      value={{
        lang: LANGS.it,
        texts: [text('a1-01'), text('a1-02')],
        code: 'it',
        tr: (s) => s,
        rt: (s) => s,
      }}
    >
      <MemoryRouter initialEntries={[`/it/text/${id}`]}>
        <Routes>
          <Route path="/it/text/:id" element={<ReaderPage />} />
        </Routes>
      </MemoryRouter>
    </LangCtx>,
  );

describe('ReaderPage audio', () => {
  it('shows a player when the text has narration', () => {
    const { container } = renderReader('a1-01');
    const player = container.querySelector('audio');
    expect(player).toHaveAttribute('aria-label', 'Listen to Testo a1-01');
    expect(player?.getAttribute('src')).toMatch(/a1-01.*\.mp3/);
  });

  it('shows nothing when it has none', () => {
    const { container } = renderReader('a1-02');
    expect(screen.getByRole('heading', { name: 'Testo a1-02' })).toBeInTheDocument();
    expect(container.querySelector('audio')).toBeNull();
  });
});

describe('ReaderPage analytics', () => {
  afterEach(() => delete window.gtag);

  it('reports the opened text with language and level', () => {
    window.gtag = vi.fn();
    renderReader('a1-02');
    expect(window.gtag).toHaveBeenCalledWith('event', 'text_open', {
      reading_language: 'it',
      level: 'A1',
      text_id: 'a1-02',
    });
  });
});

describe('ReaderPage translation', () => {
  const de = (translation?: string): ReadingText => ({
    ...text('a1-03'),
    body: 'Hallo!\n\nIch heiße Lena.',
    ...(translation && { translation }),
  });
  const renderDe = (t: ReadingText) =>
    render(
      <LangCtx
        value={{ lang: LANGS.de, texts: [t], code: 'de', tr: (s) => s, rt: (s) => s }}
      >
        <MemoryRouter initialEntries={['/de/text/a1-03']}>
          <Routes>
            <Route path="/de/text/:id" element={<ReaderPage />} />
          </Routes>
        </MemoryRouter>
      </LangCtx>,
    );

  it('pairs each paragraph with its English one, and the switch hides it', () => {
    const { container } = renderDe(de('Hello!\n\nMy name is Lena.'));
    const ps = [...container.querySelectorAll('.reading p')].map((p) => p.textContent);
    expect(ps).toEqual(['Hallo!', 'Hello!', 'Ich heiße Lena.', 'My name is Lena.']);
    const toggle = screen.getByRole('switch', { name: /English translation/ });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(container.querySelector('.reading__en')).toBeNull();
    fireEvent.click(toggle);
  });

  it('has no switch for a text without a translation', () => {
    renderDe(de());
    expect(screen.queryByRole('switch', { name: /English translation/ })).toBeNull();
  });
});
