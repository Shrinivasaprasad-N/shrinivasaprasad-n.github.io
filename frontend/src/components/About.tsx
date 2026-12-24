import { motion } from 'framer-motion';
import { Compass, Layers, ShieldCheck, Cpu } from 'lucide-react';
import type { Profile } from '../types';
import { SectionHeading } from './SectionHeading';

export function About({ profile }: { profile: Profile }) {
  return (
    <section id="about" className="relative bg-sandal-cream py-24 sm:py-28">
      <div className="pointer-events-none absolute inset-0 bg-sandal-dots opacity-40" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Narrative */}
          <div className="lg:col-span-7">
            <SectionHeading
              index="01"
              eyebrow="About Me"
              title={profile.aboutHeading}
            />

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mt-7 space-y-5 text-[1.03rem] leading-[1.75] text-navy/85"
            >
              {profile.aboutParagraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </motion.div>

            {/* Technical Interests */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.55, delay: 0.14 }}
              className="mt-9"
            >
              <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-navy/60">
                Areas of Interest
              </h3>
              <div className="mt-3.5 flex flex-wrap gap-2.5">
                {profile.aboutInterests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-lg border border-sandal-border bg-sandal-light px-3.5 py-1.5 text-sm font-medium text-navy transition-colors hover:border-orange-accent hover:bg-white"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right column: Philosophy summary + Factual Stats */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="rounded-2xl bg-navy p-7 text-sandal-cream shadow-editorial"
            >
              <div className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-orange-accent">
                <Compass className="h-4 w-4" />
                Developer Mindset
              </div>
              <p className="font-display text-xl font-semibold leading-snug text-sandal-cream">
                Understanding how systems behave beneath the framework makes every product better.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-sandal/15 pt-5 text-sm text-sandal/85">
                <div className="flex items-start gap-3">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-orange-accent" />
                  <span>Full-stack delivery from schema design to clean responsive interfaces.</span>
                </div>
                <div className="flex items-start gap-3">
                  <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-orange-accent" />
                  <span>Strong curiosity for Linux internals, OS mechanics, and networking.</span>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-accent" />
                  <span>Growing focus on writing reliable, testable, and security-conscious software.</span>
                </div>
              </div>
            </motion.div>

            {/* Factual Editable Statistics */}
            <div className="grid grid-cols-2 gap-4">
              {profile.aboutStats.map((stat, idx) => (
                <motion.div
                  key={`${stat.label}-${idx}`}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.45, delay: 0.08 + idx * 0.05 }}
                  className="group rounded-xl border border-sandal-border bg-white p-5 transition-all hover:border-orange-accent/60 hover:shadow-editorial"
                >
                  <p className="font-display text-2xl font-bold tracking-tight text-navy group-hover:text-orange-accent transition-colors sm:text-[1.75rem]">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-navy">{stat.label}</p>
                  {stat.detail && (
                    <p className="mt-1 text-xs leading-relaxed text-navy/65">{stat.detail}</p>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
