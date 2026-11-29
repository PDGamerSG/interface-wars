import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { GithubLogo, ArrowUpRight } from '@phosphor-icons/react';
import { useFlags } from '../lib/flags';
import { PixelLandscape, PixelToggle } from './pixel';
import { DEMO_VIDEO, KICKOFF, REPO, blob, tree } from '../lib/format';

export function Shell() {
  const { pathname, hash } = useLocation();
  const { pixelated, setPixelated } = useFlags();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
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

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="nav__inner">
          <Link to="/" className="brand" aria-label="Interface Wars home">
            <span className="brand__switch" aria-hidden="true">
              <i />
            </span>
            <span className="brand__name">
              Interface<b>Wars</b>
            </span>
          </Link>
          <nav className="nav__links" aria-label="Main">
            <NavLink to="/#verdict" className={() => (pathname === '/' && hash === '#verdict' ? 'active' : '')}>
              Verdict
            </NavLink>
            <NavLink to="/arena">Arena</NavLink>
            <NavLink to="/trials" end={false}>
              Trials
            </NavLink>
            <NavLink to="/#findings" className={() => (pathname === '/' && hash === '#findings' ? 'active' : '')}>
              Findings
            </NavLink>
            <NavLink to="/method">Method</NavLink>
          </nav>
          <div className="nav__actions">
            <PixelToggle on={pixelated} onChange={setPixelated} label={pixelated ? '8-bit' : 'HD'} />
            <a className="btn btn--ghost btn--sm" href={REPO}>
              <GithubLogo weight="bold" aria-hidden="true" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="footer">
        <PixelLandscape />
        <div className="footer__inner">
          <div className="footer__brand">
            <span className="brand__name">
              Interface<b>Wars</b>
            </span>
            <p>
              A pre-registered experiment run with Flagsmith Experimentation for the WeMakeDevs × Flagsmith Toggle Wars hackathon, Track 01 “Test Something
              Real”.
            </p>
          </div>
          <div className="footer__cols">
            <div>
              <h3>Evidence</h3>
              <a href={blob('prereg/PREREGISTRATION.md')}>Pre-registration</a>
              <a href={blob('prereg/DEVIATIONS.md')}>Deviations</a>
              <a href={blob('runs/main/readout.md')}>Readout</a>
              <a href={blob('runs/main/approval.json')}>Human approval</a>
              <a href={blob('runs/main/sensitivity.md')}>Sensitivity report</a>
              <a href={tree('runs/after-ship/trials')}>Post-ship trials</a>
              <a href={blob('runs/skill-check.md')}>Skill revision check</a>
            </div>
            <div>
              <h3>Build</h3>
              <a href={blob('skills/flagsmith-ops/SKILL.md')}>The Agent Skill</a>
              <a href={`${REPO}#revision-2-staged-experiment-drafts`}>Skill revisions 2 and 3</a>
              <a href={blob('docs/RELEASE_GATE.md')}>Release gate</a>
              <a href={`${REPO}#try-it`}>Run it yourself</a>
              <a href={blob('docs/OPERATIONS.md')}>Operations guide</a>
              <a href={blob('docs/EVIDENCE_INDEX.md')}>Evidence index</a>
              <a href={REPO}>Source on GitHub</a>
            </div>
            <div>
              <h3>Hackathon</h3>
              {DEMO_VIDEO && (
                <a href={DEMO_VIDEO}>
                  Demo video <ArrowUpRight aria-hidden="true" />
                </a>
              )}
              <a href="https://www.wemakedevs.org/hackathons/flagsmith">
                Toggle Wars <ArrowUpRight aria-hidden="true" />
              </a>
              <a href={KICKOFF}>
                Kickoff stream <ArrowUpRight aria-hidden="true" />
              </a>
              <a href={blob('docs/FLAGSMITH_FINDINGS.md#upstream-status')}>Upstream PRs and issues</a>
              <a href="https://www.flagsmith.com/">
                Flagsmith <ArrowUpRight aria-hidden="true" />
              </a>
              <a href="https://github.com/Flagsmith/flagsmith">
                Flagsmith on GitHub <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        <div className="footer__base">
          <span>
            <a href={blob('LICENSE')}>MIT licensed</a> · data exported from <a href={tree('runs/main')}>runs/main</a>
          </span>
          <span className="mono">flag render_mode = {pixelated ? '8bit' : 'hd'}</span>
        </div>
      </footer>
    </>
  );
}
