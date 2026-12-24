import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Code2, Cpu, Network, Shield } from 'lucide-react';
import type { LearningTopic } from '../types';
import { SectionHeading } from './SectionHeading';

const TRACKS = [
  { key: 'ALL', label: 'All Tracks', icon: BookOpen },
  { key: 'SYSTEMS', label: 'Systems', icon: Cpu },
  { key: 'NETWORKING', label: 'Networking', icon: Network },
  { key: 'SECURITY', label: 'Security', icon: Shield },
  { key: 'DEVELOPMENT', label: 'Development', icon: Code2 },
];

export function Learning({ topics }: { topics: LearningTopic[] }) {
  const [activeTrack, setActiveTrack] = useState('ALL');

  const filtered = useMemo(() => {
    if (activeTrack === 'ALL') return topics;
    return topics.filter((t) => t.category.toUpperCase() === activeTrack);
  }, [activeTrack, topics]);

  return (
    <section id="learning" className="relative bg-sandal-cream py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            index="05"
            eyebrow="Continuous Growth"
            title="Always Learning. Always Building."
            description="Ongoing technical study areas and hands-on lab topics I am actively exploring — presented transparently as learning journeys, not certifications."
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-10 flex flex-wrap gap-2.5">
          {TRACKS.map((track) => {
            const Icon = track.icon;
            const active = activeTrack === track.key;
            return (
              <button
                key={track.key}
                type="button"
                onClick={() => setActiveTrack(track.key)}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'border-navy bg-navy text-sandal-cream shadow-md'
                    : 'border-sandal-border bg-white text-navy hover:border-orange-accent'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-orange-accent' : 'text-navy/60'}`} />
                {track.label}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((topic, idx) => (
            <motion.div
              key={topic.id}
              layout
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.2) }}
              className="group flex flex-col justify-between rounded-xl border border-sandal-border bg-white p-5 transition-all hover:border-orange-accent/60 hover:shadow-editorial"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-orange-accent">
                    {topic.category}
                  </span>
                  <span className="rounded-full bg-sandal-light px-2.5 py-0.5 font-mono text-[10px] font-medium text-navy/80">
                    {topic.focusLevel}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-navy group-hover:text-navy">
                  {topic.title}
                </h3>
                {topic.description && (
                  <p className="mt-2 text-sm leading-relaxed text-navy/75">{topic.description}</p>
                )}
              </div>
              <div className="mt-4 h-0.5 w-10 rounded-full bg-sandal-border transition-all duration-300 group-hover:w-20 group-hover:bg-orange-accent" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
