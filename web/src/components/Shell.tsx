import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { ArrowUpRight, GithubLogo } from '@phosphor-icons/react';
import { REPO, blob } from '../lib/format';
import { SwitchMark } from './marks';

export function Shell() {
  const { pathname, hash } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  const homeHash = (target: string) => () => (pathname === '/' && hash === target ? 'active' : '');

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="nav__pill">
          <Link to="/" className="brand" aria-label="Interface Wars home">
            <SwitchMark />
            <span className="brand__name">
              Interface <em>Wars</em>
            </span>
          </Link>
          <nav className="nav__links" aria-label="Main">
            <NavLink to="/#verdict" className={homeHash('#verdict')}>
              Verdict
            </NavLink>
            <NavLink to="/arena">Arena</NavLink>
            <NavLink to="/trials">Trials</NavLink>
            <NavLink to="/#findings" className={homeHash('#findings')}>
              Findings
            </NavLink>
            <NavLink to="/method">Method</NavLink>
          </nav>
          <a className="btn btn--ink btn--sm" href={REPO}>
            <GithubLogo weight="fill" aria-hidden="true" />
            <span>Source</span>
          </a>
        </div>
      </header>
      <nav className="tabbar" aria-label="Main, compact">
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/arena">Arena</NavLink>
        <NavLink to="/trials">Trials</NavLink>
        <NavLink to="/method">Method</NavLink>
      </nav>
      <main id="main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer__top">
          <p className="footer__lead">
            A pre-registered experiment, run by <em>Flagsmith Experimentation</em>, for the WeMakeDevs × Flagsmith Toggle Wars hackathon.
          </p>
          <div className="footer__cols">
            <div>
              <h3>Evidence</h3>
              <a href={blob('prereg/PREREGISTRATION.md')}>Pre-registration</a>
              <a href={blob('runs/main/readout.md')}>Readout</a>
              <a href={blob('runs/main/approval.json')}>Human approval</a>
              <a href={blob('runs/main/sensitivity.md')}>Sensitivity report</a>
            </div>
            <div>
              <h3>Build</h3>
              <a href={blob('skills/flagsmith-ops/SKILL.md')}>The Agent Skill</a>
              <a href={blob('docs/FLAGSMITH_FINDINGS.md')}>Flagsmith findings</a>
              <a href={blob('docs/EVIDENCE_INDEX.md')}>Evidence index</a>
              <a href={REPO}>Source code</a>
            </div>
            <div>
              <h3>Elsewhere</h3>
              <a href="https://www.wemakedevs.org/hackathons/flagsmith">
                Toggle Wars <ArrowUpRight aria-hidden="true" />
              </a>
              <a href="https://www.flagsmith.com/">
                Flagsmith <ArrowUpRight aria-hidden="true" />
              </a>
              <a href="https://github.com/Flagsmith/flagsmith">
                Flagsmith on GitHub <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        <div className="footer__mark" aria-hidden="true">
          Interface <em>Wars</em>
        </div>
        <div className="container footer__base">
          <span>MIT licensed</span>
          <span className="mono">every number on this site is read from runs/main</span>
        </div>
      </footer>
    </>
  );
}
