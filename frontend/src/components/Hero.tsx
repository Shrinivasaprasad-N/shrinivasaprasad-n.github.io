import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  Download,
  Github,
  Linkedin,
  Mail,
  MapPin,
  User,
} from 'lucide-react';
import type { Profile, ResumeFile } from '../types';

function renderHighlightedLine(line: string, highlights: string[]) {
  if (!highlights.length) return line;
  const escaped = highlights
    .filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escaped.length) return line;
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = line.split(regex);
  return parts.map((part, i) => {
    const isMatch = highlights.some((w) => w.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <span key={i} className="text-orange-accent">
          {part}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function Hero({
  profile,
  activeResume,
}: {
  profile: Profile;
  activeResume: ResumeFile | null;
}) {
  const lines = profile.heroHeadingLines.length
    ? profile.heroHeadingLines
    : ['Building Products.', 'Solving Problems.', 'Engineering the Future.'];

  return (
    <section
      id="home"
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-navy pt-24 text-sandal-cream"
    >
      {/* Subtle architectural grid & warm radial glow */}
      <div className="pointer-events-none absolute inset-0 bg-navy-grid opacity-70" />
      <div
        className="pointer-events-none absolute -right-40 top-10 h-[540px] w-[540px] rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F38C2B 0%, transparent 65%)' }}
      />
      <div
        className="pointer-events-none absolute -left-32 bottom-0 h-[420px] w-[420px] rounded-full opacity-15 blur-3xl"
        style={{ background: 'radial-gradient(circle, #E7D7BA 0%, transparent 70%)' }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-sandal/20 bg-navy-deep/70 px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-sandal"
            >
              <span className="h-2 w-2 rounded-full bg-orange-accent" />
              {profile.heroEyebrow}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-sandal-cream sm:text-5xl xl:text-[4rem]"
            >
              {lines.map((line, idx) => (
                <span key={idx} className="block">
                  {renderHighlightedLine(line, profile.heroHighlightWords)}
                </span>
              ))}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-sandal/80 sm:text-lg"
            >
              {profile.heroIntro}
            </motion.p>

            {/* Primary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="group inline-flex items-center gap-2 rounded-lg bg-orange-accent px-6 py-3.5 text-sm font-semibold text-navy-deep shadow-orange-glow transition-all hover:bg-orange-hover hover:-translate-y-0.5"
              >
                Explore My Work
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>

              <a
                href={activeResume?.downloadUrl || '/api/resume/file?download=1'}
                className="inline-flex items-center gap-2 rounded-lg border border-sandal/35 bg-navy-deep/40 px-6 py-3.5 text-sm font-semibold text-sandal-cream transition-all hover:border-orange-accent hover:bg-navy-soft hover:-translate-y-0.5"
              >
                <Download className="h-4 w-4 text-orange-accent" />
                Download Resume
              </a>
            </motion.div>

            {/* Socials & Location */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.32 }}
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-sandal/15 pt-6"
            >
              <div className="flex items-center gap-2.5">
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub profile"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sandal/20 bg-navy-deep/50 text-sandal transition-all hover:border-orange-accent hover:text-orange-accent hover:-translate-y-0.5"
                >
                  <Github className="h-4 w-4" />
                </a>
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn profile"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sandal/20 bg-navy-deep/50 text-sandal transition-all hover:border-orange-accent hover:text-orange-accent hover:-translate-y-0.5"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
                <a
                  href={`mailto:${profile.email}`}
                  aria-label="Send email"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sandal/20 bg-navy-deep/50 text-sandal transition-all hover:border-orange-accent hover:text-orange-accent hover:-translate-y-0.5"
                >
                  <Mail className="h-4 w-4" />
                </a>
              </div>

              <span className="hidden h-5 w-px bg-sandal/20 sm:block" />

              <div className="inline-flex items-center gap-2 text-sm text-sandal/80">
                <MapPin className="h-4 w-4 text-orange-accent" />
                <span>Karnataka, India</span>
                <span className="hidden text-sandal/40 sm:inline">·</span>
                <span className="hidden font-mono text-xs text-sandal/60 sm:inline">
                  {profile.location}
                </span>
              </div>
            </motion.div>
          </div>

          {/* RIGHT COLUMN — ACTUAL UPLOADED PHOTO */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[440px] lg:col-span-5 lg:max-w-none"
          >
            <div className="relative mx-auto max-w-[420px]">
              {/* Restrained editorial offset frame */}
              <div
                aria-hidden="true"
                className="absolute -bottom-3.5 -right-3.5 inset-0 rounded-2xl border border-orange-accent/55 bg-navy-deep/40"
              />
              <div
                aria-hidden="true"
                className="absolute -left-3 -top-3 h-14 w-14 rounded-tl-2xl border-l-2 border-t-2 border-sandal/60"
              />

              <div
                data-byte-perch="hero-profile"
                className="relative overflow-hidden rounded-2xl border border-sandal/25 bg-sandal p-2 shadow-editorial-lg"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-navy-deep">
                  {profile.profilePhotoUrl ? (
                    <motion.img
                      src={profile.profilePhotoUrl}
                      alt={`${profile.fullName} — Software Developer`}
                      className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
                      loading="eager"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-sandal/60">
                      <User className="h-14 w-14" />
                      <span className="font-mono text-xs uppercase tracking-widest">
                        Profile Photo
                      </span>
                    </div>
                  )}
                </div>

                {/* Subtle portrait caption bar */}
                <div className="mt-2.5 flex items-center justify-between px-2 pb-1 text-navy">
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold leading-tight">
                      {profile.fullName}
                    </p>
                    <p className="truncate text-[11px] font-medium text-navy/70">
                      Software Developer Intern · Turya Tech Solutions
                    </p>
                  </div>
                  <span className="ml-2 shrink-0 rounded-full bg-navy px-2.5 py-1 font-mono text-[10px] font-medium text-sandal">
                    2026
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="relative z-10 flex justify-center pb-6">
        <a
          href="#about"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="group inline-flex flex-col items-center gap-2 text-sandal/60 transition-colors hover:text-orange-accent"
          aria-label="Scroll to About section"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.25em]">Scroll</span>
          <motion.span
            animate={{ y: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-sandal/25 group-hover:border-orange-accent"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </motion.span>
        </a>
      </div>
    </section>
  );
}
