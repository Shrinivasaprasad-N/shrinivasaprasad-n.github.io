import { motion } from 'framer-motion';
import { Award, Briefcase, Calendar, CheckCircle2, GraduationCap, ArrowUpRight } from 'lucide-react';
import type { Certification, Education, Experience, Project } from '../types';
import { SectionHeading } from './SectionHeading';

export function ExperienceSection({
  experiences,
  education,
  certifications,
  projects,
  onJumpToProject,
}: {
  experiences: Experience[];
  education: Education[];
  certifications: Certification[];
  projects: Project[];
  onJumpToProject: (slug: string) => void;
}) {
  const projectMap = new Map(projects.map((p) => [p.slug, p]));

  return (
    <section id="experience" className="relative bg-sandal/65 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="02"
          eyebrow="Experience & Education"
          title="Building Real Products. Gaining Real Experience."
          description="Hands-on startup engineering alongside formal computer science education."
        />

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Work Experience Timeline */}
          <div className="space-y-6 lg:col-span-7">
            {experiences.map((exp, idx) => (
              <motion.article
                key={exp.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.55, delay: idx * 0.08 }}
                className="relative overflow-hidden rounded-2xl border border-navy/10 bg-white p-6 shadow-editorial sm:p-8"
              >
                <div className="absolute inset-y-0 left-0 w-1.5 bg-orange-accent" />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy text-sandal">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-bold text-navy">{exp.company}</h3>
                      <p className="text-base font-semibold text-orange-accent">{exp.role}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sandal-border bg-sandal-light px-3.5 py-1.5 font-mono text-xs font-medium text-navy">
                    <Calendar className="h-3.5 w-3.5 text-orange-accent" />
                    {exp.duration}
                  </span>
                </div>

                <p className="mt-5 text-[0.98rem] leading-relaxed text-navy/80">
                  {exp.companySummary}
                </p>

                <ul className="mt-6 space-y-2.5">
                  {exp.responsibilities.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-navy/85">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-orange-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {exp.linkedProjectSlugs.length > 0 && (
                  <div className="mt-7 border-t border-sandal/80 pt-5">
                    <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-navy/60">
                      Connected Products
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {exp.linkedProjectSlugs.map((slug) => {
                        const proj = projectMap.get(slug);
                        if (!proj) return null;
                        return (
                          <button
                            key={slug}
                            type="button"
                            onClick={() => onJumpToProject(slug)}
                            className="group inline-flex items-center gap-2 rounded-lg border border-navy/15 bg-sandal-cream px-4 py-2 text-sm font-semibold text-navy transition-all hover:border-orange-accent hover:bg-navy hover:text-sandal-cream"
                          >
                            <span>{proj.title}</span>
                            <ArrowUpRight className="h-4 w-4 text-orange-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.article>
            ))}
          </div>

          {/* Education & Certifications */}
          <div className="space-y-6 lg:col-span-5">
            {education.map((edu, idx) => (
              <motion.div
                key={edu.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.5, delay: 0.1 + idx * 0.06 }}
                className="rounded-2xl bg-navy p-6 text-sandal-cream shadow-editorial sm:p-7"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-soft text-orange-accent">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-sandal/70">
                    Education
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold leading-snug text-sandal-cream">
                  {edu.degree}
                </h3>
                <p className="mt-1.5 text-sm font-medium text-orange-accent">{edu.institution}</p>
                <p className="text-sm text-sandal/75">{edu.university}</p>
                <span className="mt-3 inline-block rounded-full border border-sandal/20 bg-navy-deep/60 px-3 py-1 font-mono text-xs text-sandal">
                  {edu.duration}
                </span>
                {edu.details && (
                  <p className="mt-4 text-sm leading-relaxed text-sandal/80">{edu.details}</p>
                )}
              </motion.div>
            ))}

            {certifications.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.5, delay: 0.18 }}
                className="rounded-2xl border border-sandal-border bg-sandal-cream p-6"
              >
                <div className="flex items-center gap-2.5 text-navy">
                  <Award className="h-5 w-5 text-orange-accent" />
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.2em]">
                    Recognition
                  </h3>
                </div>
                <div className="mt-4 space-y-4">
                  {certifications.map((cert) => (
                    <div key={cert.id} className="border-l-2 border-orange-accent pl-4">
                      <p className="font-display text-base font-bold text-navy">{cert.title}</p>
                      {(cert.issuer || cert.year) && (
                        <p className="text-xs font-medium text-navy/65">
                          {[cert.issuer, cert.year].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {cert.details && (
                        <p className="mt-1 text-sm leading-relaxed text-navy/75">{cert.details}</p>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
