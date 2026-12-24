import { motion } from 'framer-motion';
import {
  Braces,
  CheckCircle,
  Code2,
  Cpu,
  Database,
  GitBranch,
  Globe,
  Layers,
  Network,
  Search,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { Skill } from '../types';
import { SectionHeading } from './SectionHeading';

const CATEGORY_ORDER = [
  'Programming',
  'Backend Development',
  'Frontend Development',
  'Databases',
  'Developer Tools',
  'AI Tools',
  'Additional Technical Interests',
];

const CATEGORY_META: Record<string, { icon: typeof Code2; badge: string }> = {
  Programming: { icon: Code2, badge: 'Core Languages' },
  'Backend Development': { icon: Server, badge: 'Server & APIs' },
  'Frontend Development': { icon: Layers, badge: 'User Interfaces' },
  Databases: { icon: Database, badge: 'Data Storage' },
  'Developer Tools': { icon: Wrench, badge: 'Workflow' },
  'AI Tools': { icon: Sparkles, badge: 'Productivity' },
  'Additional Technical Interests': { icon: Cpu, badge: 'Exploring & Foundations' },
};

function getSkillIcon(key: string) {
  switch (key) {
    case 'server':
    case 'flask':
    case 'api':
      return Server;
    case 'db':
    case 'mongo':
    case 'table':
      return Database;
    case 'terminal':
      return Terminal;
    case 'github':
    case 'git':
    case 'gitbranch':
      return GitBranch;
    case 'shield':
      return Shield;
    case 'network':
      return Network;
    case 'cpu':
      return Cpu;
    case 'smartphone':
      return Smartphone;
    case 'sparkles':
      return Sparkles;
    case 'search':
      return Search;
    case 'globe':
      return Globe;
    case 'check':
      return CheckCircle;
    case 'braces':
      return Braces;
    case 'layers':
      return Layers;
    default:
      return Code2;
  }
}

export function Skills({ skills }: { skills: Skill[] }) {
  const grouped = new Map<string, Skill[]>();
  skills.forEach((skill) => {
    const list = grouped.get(skill.category) || [];
    list.push(skill);
    grouped.set(skill.category, list);
  });

  const categories = [
    ...CATEGORY_ORDER.filter((c) => grouped.has(c)),
    ...Array.from(grouped.keys()).filter((c) => !CATEGORY_ORDER.includes(c)),
  ];

  return (
    <section id="skills" className="relative bg-sandal/60 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            index="04"
            eyebrow="Skills"
            title="My Technical Toolkit."
            description="Practical development technologies I build with today, kept honest and distinct from ongoing learning interests — no inflated percentages."
          />
          <div className="flex flex-wrap gap-3 text-xs font-medium text-navy/80">
            <span className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-3.5 py-1.5">
              <span className="h-2 w-2 rounded-full bg-navy" />
              Practical Stack
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-accent/40 bg-orange-soft/60 px-3.5 py-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-accent" />
              Exploring / Foundational
            </span>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, idx) => {
            const list = grouped.get(category) || [];
            const meta = CATEGORY_META[category] || { icon: Code2, badge: 'Toolkit' };
            const Icon = meta.icon;
            const isInterests = category === 'Additional Technical Interests';

            return (
              <motion.div
                key={category}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
                className={`rounded-2xl border p-6 transition-all hover:shadow-editorial ${
                  isInterests
                    ? 'border-navy/15 bg-navy text-sandal-cream md:col-span-2 lg:col-span-3'
                    : 'border-sandal-border bg-white text-navy'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        isInterests
                          ? 'bg-navy-soft text-orange-accent'
                          : 'bg-sandal-light text-navy'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold leading-tight">{category}</h3>
                      <p
                        className={`font-mono text-[10px] uppercase tracking-[0.16em] ${
                          isInterests ? 'text-sandal/65' : 'text-navy/55'
                        }`}
                      >
                        {meta.badge}
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className={`mt-5 flex flex-wrap gap-2.5 ${
                    isInterests ? 'sm:gap-3' : ''
                  }`}
                >
                  {list.map((skill) => {
                    const SkillIcon = getSkillIcon(skill.iconKey);
                    const isExploring =
                      skill.skillType === 'interest' || skill.skillType === 'foundational';
                    return (
                      <div
                        key={skill.id}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-all ${
                          isInterests
                            ? 'border-sandal/20 bg-navy-deep/65 text-sandal-cream hover:border-orange-accent'
                            : isExploring
                              ? 'border-orange-accent/35 bg-orange-soft/45 text-navy hover:border-orange-accent'
                              : 'border-sandal-border bg-sandal-cream text-navy hover:border-navy/35 hover:bg-white'
                        }`}
                      >
                        <SkillIcon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isInterests || isExploring ? 'text-orange-accent' : 'text-navy/70'
                          }`}
                        />
                        <span className="font-medium">{skill.name}</span>
                        {skill.note && (
                          <span
                            className={`hidden font-mono text-[10px] sm:inline ${
                              isInterests ? 'text-sandal/55' : 'text-navy/50'
                            }`}
                          >
                            · {skill.note}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
