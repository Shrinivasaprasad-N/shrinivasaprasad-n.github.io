import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ExternalLink, Github, Smartphone, Sparkles } from 'lucide-react';
import type { Project } from '../types';
import { ProjectModal } from './ProjectModal';
import { ProjectVisual } from './ProjectVisual';
import { SectionHeading } from './SectionHeading';

export function Projects({
  projects,
  highlightedSlug,
}: {
  projects: Project[];
  highlightedSlug: string | null;
}) {
  const [selected, setSelected] = useState<Project | null>(null);

  return (
    <section id="projects" className="relative bg-sandal-cream py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="03"
          eyebrow="Featured Work"
          title="Selected Products & Engineering Projects."
          description="Real-world SaaS, enterprise software, mobile applications, healthcare inventory systems, and agricultural marketplaces."
        />

        <div className="mt-16 space-y-12">
          {projects.map((project, idx) => {
            const reversed = idx % 2 === 1;
            const isHighlighted = highlightedSlug === project.slug;
            return (
              <motion.article
                key={project.id}
                id={`project-${project.slug}`}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className={`group grid grid-cols-1 items-stretch gap-6 overflow-hidden rounded-2xl border bg-white p-5 shadow-editorial transition-all sm:p-7 lg:grid-cols-12 lg:gap-8 ${
                  isHighlighted
                    ? 'border-orange-accent ring-2 ring-orange-accent/35'
                    : 'border-sandal-border hover:border-navy/25 hover:shadow-editorial-lg'
                }`}
              >
                {/* Visual column */}
                <div
                  className={`min-h-[260px] lg:col-span-5 ${
                    reversed ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <ProjectVisual project={project} />
                </div>

                {/* Narrative column */}
                <div
                  className={`flex flex-col justify-between lg:col-span-7 ${
                    reversed ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-orange-accent">
                        {String(idx + 1).padStart(2, '0')} · {project.category}
                      </span>
                      {project.statusBadge && (
                        <span className="rounded-full border border-navy/15 bg-sandal-light px-3 py-1 font-mono text-[11px] font-medium text-navy">
                          {project.statusBadge}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                      {project.title}
                    </h3>
                    {project.subtitle && (
                      <p className="mt-1 text-sm font-medium text-navy/65">{project.subtitle}</p>
                    )}

                    <p className="mt-4 text-[0.98rem] leading-relaxed text-navy/80">
                      {project.description}
                    </p>

                    {project.highlights.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {project.highlights.map((h, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-soft/60 px-3 py-1 text-xs font-medium text-navy"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-orange-accent" />
                            {h}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-sandal-border bg-sandal-cream px-2.5 py-1 font-mono text-[11px] font-medium text-navy"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-sandal/80 pt-5">
                    <button
                      type="button"
                      onClick={() => setSelected(project)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-sandal-cream transition-all hover:bg-navy-soft hover:-translate-y-0.5"
                    >
                      View Details
                      <ArrowUpRight className="h-4 w-4 text-orange-accent" />
                    </button>

                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-orange-accent px-4 py-2.5 text-sm font-semibold text-navy-deep transition-all hover:bg-orange-hover hover:-translate-y-0.5"
                      >
                        {project.liveLabel || 'Visit Live Website'}
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}

                    {project.playStoreUrl ? (
                      <a
                        href={project.playStoreUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-navy/20 bg-sandal-light px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-orange-accent"
                      >
                        <Smartphone className="h-4 w-4 text-orange-accent" />
                        Google Play Store
                      </a>
                    ) : project.visualTheme === 'raitha-rakshe' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-sandal-border bg-sandal-light px-4 py-2.5 text-xs font-semibold text-navy">
                        <Smartphone className="h-4 w-4 text-orange-accent" />
                        Published on Google Play Store
                      </span>
                    ) : null}

                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-navy/20 bg-white px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-orange-accent"
                      >
                        <Github className="h-4 w-4" />
                        GitHub
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      <ProjectModal project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
