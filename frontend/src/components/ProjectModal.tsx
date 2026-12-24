import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ExternalLink, Github, Smartphone, Sparkles, X } from 'lucide-react';
import type { Project } from '../types';
import { ProjectVisual } from './ProjectVisual';

export function ProjectModal({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-navy-deep/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 18 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-sandal/25 bg-sandal-cream shadow-2xl"
          >
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-sandal-border bg-sandal-cream/95 px-6 py-4 backdrop-blur-sm">
              <div className="min-w-0">
                <p className="truncate font-mono text-[11px] uppercase tracking-[0.18em] text-orange-accent">
                  {project.category}
                </p>
                <h3
                  id="project-modal-title"
                  className="truncate font-display text-xl font-bold text-navy sm:text-2xl"
                >
                  {project.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="ml-4 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-navy/15 bg-white text-navy transition-colors hover:border-orange-accent hover:text-orange-accent"
                aria-label="Close project details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              <div className="h-[260px] w-full sm:h-[320px]">
                <ProjectVisual project={project} />
              </div>

              {project.tagline && (
                <p className="border-l-2 border-orange-accent pl-4 font-display text-lg font-medium text-navy">
                  {project.tagline}
                </p>
              )}

              <p className="text-[1.02rem] leading-relaxed text-navy/85">{project.description}</p>

              <div className="flex flex-wrap gap-2">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md bg-navy px-3 py-1 font-mono text-xs font-medium text-sandal"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {project.features.length > 0 && (
                  <div className="rounded-xl border border-sandal-border bg-white p-5">
                    <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-navy">
                      Key Features
                    </h4>
                    <ul className="mt-3.5 space-y-2.5 text-sm text-navy/80">
                      {project.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-orange-accent" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {project.contributions.length > 0 && (
                  <div className="rounded-xl border border-sandal-border bg-sandal-light p-5">
                    <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-navy">
                      My Contribution
                    </h4>
                    <ul className="mt-3.5 space-y-2.5 text-sm text-navy/85">
                      {project.contributions.map((c, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-orange-accent" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {project.highlights.length > 0 && (
                <div className="rounded-xl bg-navy p-5 text-sandal-cream">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-orange-accent">
                    Highlights &amp; Notes
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-sandal/85">
                    {project.highlights.map((h, i) => (
                      <li key={i}>• {h}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-3 border-t border-sandal-border pt-5">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-5 py-2.5 text-sm font-semibold text-navy-deep transition-colors hover:bg-orange-hover"
                  >
                    {project.liveLabel || 'Visit Live Website'}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                {project.playStoreUrl && (
                  <a
                    href={project.playStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-sandal-cream transition-colors hover:bg-navy-soft"
                  >
                    <Smartphone className="h-4 w-4 text-orange-accent" />
                    Google Play Store
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-navy/20 bg-white px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-orange-accent"
                  >
                    <Github className="h-4 w-4" />
                    Source Code
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
