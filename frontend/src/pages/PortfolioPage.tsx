import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { PortfolioPayload } from '../types';
import { About } from '../components/About';
import { Contact } from '../components/Contact';
import { ExperienceSection } from '../components/Experience';
import { Footer } from '../components/Footer';
import { GitHubSection } from '../components/GitHubSection';
import { Hero } from '../components/Hero';
import { Learning } from '../components/Learning';
import { Navbar } from '../components/Navbar';
import { Philosophy } from '../components/Philosophy';
import { Projects } from '../components/Projects';
import { ResumeSection } from '../components/ResumeSection';
import { Skills } from '../components/Skills';
import { ByteController, type ByteExternalEvent } from '../components/BYTE/ByteController';

export function PortfolioPage() {
  const [data, setData] = useState<PortfolioPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  const [byteEvent, setByteEvent] = useState<ByteExternalEvent | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getPortfolio()
      .then((payload) => {
        if (!active) return;
        setData(payload);
        if (payload.profile.seoTitle) {
          document.title = payload.profile.seoTitle;
        }
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && payload.profile.seoDescription) {
          metaDesc.setAttribute('content', payload.profile.seoDescription);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load portfolio.');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleJumpToProject = (slug: string) => {
    setHighlightedSlug(slug);
    const el = document.getElementById(`project-${slug}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => setHighlightedSlug(null), 2600);
  };

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy px-6 text-center text-sandal-cream">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-orange-accent">
          Connection Error
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold">Could not load portfolio data</h1>
        <p className="mt-3 max-w-md text-sm text-sandal/80">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 rounded-lg bg-orange-accent px-6 py-2.5 text-sm font-semibold text-navy-deep"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy text-sandal-cream">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-xl border border-sandal/25 bg-navy-deep font-display text-xl font-bold text-sandal">
          SN
          <span className="absolute bottom-2 right-2 h-2 w-2 animate-ping rounded-full bg-orange-accent" />
        </div>
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.24em] text-sandal/65">
          Loading Portfolio
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sandal-cream text-navy">
      <Navbar shortName={data.profile.shortName} monogram={data.profile.monogram} />
      <main>
        <Hero profile={data.profile} activeResume={data.activeResume} />
        <About profile={data.profile} />
        <ExperienceSection
          experiences={data.experiences}
          education={data.education}
          certifications={data.certifications}
          projects={data.projects}
          onJumpToProject={handleJumpToProject}
        />
        <Projects projects={data.projects} highlightedSlug={highlightedSlug} />
        <Skills skills={data.skills} />
        <Learning topics={data.learningTopics} />
        <Philosophy profile={data.profile} />
        <GitHubSection githubUrl={data.profile.githubUrl} />
        <ResumeSection activeResume={data.activeResume} />
        <Contact
          profile={data.profile}
          onFormFocus={() => setByteEvent({ type: 'contact-focus', nonce: Date.now() })}
          onSubmitSuccess={() => setByteEvent({ type: 'contact-success', nonce: Date.now() })}
        />
      </main>
      <Footer profile={data.profile} />
      <ByteController settings={data.byteSettings} externalEvent={byteEvent} />
    </div>
  );
}
