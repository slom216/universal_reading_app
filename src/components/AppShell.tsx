import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import logoMark from '../assets/art/logo-mark.png';
import { useProgress } from '../store/progress';
import { ThemeToggle } from './ThemeToggle';
import staircase from '../assets/art/footer-staircase.webp';

/** The path the initial HTML was prerendered for, read from its canonical link. */
const servedPath = (() => {
  const href = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
  return href ? new URL(href).pathname : null;
})();

export function AppShell() {
  const lastLang = useProgress((s) => s.settings.lastLang);
  const NAV = [
    { to: '/', label: 'Home', end: true },
    // Back to the last language read, else the reading language picker.
    { to: lastLang ? `/${lastLang}` : '/reading', label: 'Reading', end: false },
    { to: '/phrases', label: 'Phrases', end: false },
    { to: '/pronunciation', label: 'Pronunciation', end: false },
    { to: '/saga', label: 'Saga', end: false },
    { to: '/associations', label: 'Associations', end: false },
    { to: '/quest', label: 'Quest', end: false },
    { to: '/progress', label: 'Progress', end: false },
    { to: '/settings', label: 'Settings', end: false },
  ];
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  // The narrow-screen menu is open for the page it was opened on, so navigating closes it.
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname;

  // Announce page changes to screen readers and start each page at the top.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    mainRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [pathname]);

  // The prerendered head already has the best title for the page it was served for, so
  // keep it. After client navigation (or when the service worker serves its cached shell)
  // name the page after its h1, watching for it: lazy pages render a loading state first.
  useEffect(() => {
    if (pathname === servedPath) return;
    const main = mainRef.current!;
    const update = () => {
      const h1 = main.querySelector('h1')?.textContent;
      document.title = h1 ? `${h1} · DeuLern Polyglot` : 'DeuLern Polyglot';
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(main, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header
        className="app-header"
        onKeyDown={(e) => e.key === 'Escape' && menuOpen && setMenuFor(null)}
      >
        <div className="app-header__inner">
          <div className="app-header__bar">
            <NavLink to="/" className="app-brand">
              <img
                className="app-brand__mark"
                src={logoMark}
                alt=""
                width={38}
                height={41}
              />
              <span className="app-brand__word">DeuLern</span>{' '}
              <span className="app-brand__app">Polyglot</span>
            </NavLink>
            <nav
              id="app-nav"
              className={menuOpen ? 'app-nav is-open' : 'app-nav'}
              aria-label="Main"
              onClick={() => setMenuFor(null)}
            >
              {/* Layout-neutral on wide screens; the narrow-screen menu animates its height. */}
              <div className="app-nav__list">
                {NAV.map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.end} className="app-nav__link">
                    {n.label}
                  </NavLink>
                ))}
                {/* The header's deulern.com button does not fit beside the menu button. */}
                <a className="app-nav__link app-nav__external" href="https://deulern.com">
                  deulern.com →
                </a>
              </div>
            </nav>
            <div className="app-header__end">
              <ThemeToggle />
              <button
                type="button"
                className="menu-toggle"
                aria-expanded={menuOpen}
                aria-controls="app-nav"
                aria-label="Menu"
                onClick={() => setMenuFor(menuOpen ? null : pathname)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    d={menuOpen ? 'M5 5l14 14M19 5L5 19' : 'M3 6h18M3 12h18M3 18h18'}
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              </button>
              <a
                className="button button--secondary button--arrow app-header__home"
                href="https://deulern.com"
              >
                deulern.com
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="app-main" id="main-content" tabIndex={-1} ref={mainRef}>
        <div className="app-main__inner">
          <Outlet />
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <div className="app-footer__bar">
            <a className="app-footer__brand" href="https://deulern.com">
              <img src={logoMark} alt="" width={38} height={41} />
              DeuLern
            </a>
            <p className="app-footer__note">
              Polyglot is part of the <a href="https://deulern.com">DeuLern</a> family.
              <br />
              All texts are written for this app. Your progress is stored only in this
              browser. <NavLink to="/about">About</NavLink> ·{' '}
              <a href="#cookies" data-consent-open>
                Cookies
              </a>
            </p>
          </div>
        </div>
        {/* Decoration, rising out of the sheet's bottom-right corner behind the page. */}
        <img
          className="app-footer__art"
          src={staircase}
          alt=""
          width={206}
          height={201}
          loading="lazy"
        />
      </footer>
    </div>
  );
}
