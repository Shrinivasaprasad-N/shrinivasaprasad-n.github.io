import { motion } from 'framer-motion';
import { Quote } from 'lucide-react';
import type { Profile } from '../types';

export function Philosophy({ profile }: { profile: Profile }) {
  return (
    <section id="philosophy" className="relative overflow-hidden bg-navy py-24 text-sandal-cream sm:py-28">
      <div className="pointer-events-none absolute inset-0 bg-navy-grid opacity-55" />
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[720px] -translate-x-1/2 rounded-full opacity-15 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F38C2B 0%, transparent 70%)' }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="font-mono text-xs font-medium uppercase tracking-[0.25em] text-orange-accent">
            Developer Philosophy
          </p>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight text-sandal-cream sm:text-5xl">
            {profile.philosophyHeading}
          </h2>
        </motion.div>

        <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profile.philosophyPrinciples.map((principle, idx) => (
            <motion.div
              key={`${principle.title}-${idx}`}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: idx * 0.05 }}
              className="rounded-xl border border-sandal/15 bg-navy-deep/70 p-6 transition-colors hover:border-orange-accent/60"
            >
              <span className="font-mono text-xs font-semibold text-orange-accent">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-sandal-cream">
                {principle.title}
              </h3>
              {principle.note && (
                <p className="mt-2 text-sm leading-relaxed text-sandal/75">{principle.note}</p>
              )}
            </motion.div>
          ))}
        </div>

        <motion.blockquote
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.55, delay: 0.15 }}
          className="mx-auto mt-14 flex max-w-2xl flex-col items-center rounded-2xl border border-orange-accent/35 bg-sandal px-8 py-8 text-center text-navy shadow-editorial-lg"
        >
          <Quote className="h-7 w-7 text-orange-accent" />
          <p className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            &ldquo;{profile.philosophyQuote}&rdquo;
          </p>
        </motion.blockquote>
      </div>
    </section>
  );
}
