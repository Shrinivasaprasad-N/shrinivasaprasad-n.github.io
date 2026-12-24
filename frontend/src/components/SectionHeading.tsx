import { motion } from 'framer-motion';

interface SectionHeadingProps {
  index?: string;
  eyebrow: string;
  title: string;
  description?: string;
  theme?: 'light' | 'dark';
  align?: 'left' | 'center';
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  theme = 'light',
  align = 'left',
}: SectionHeadingProps) {
  const isDark = theme === 'dark';
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}
    >
      <div
        className={`mb-3 inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.2em] ${
          isDark ? 'text-orange-accent' : 'text-navy/70'
        }`}
      >
        {index && (
          <span className="font-semibold text-orange-accent">{index}</span>
        )}
        <span className={`h-px w-6 ${isDark ? 'bg-orange-accent/70' : 'bg-orange-accent'}`} />
        <span>{eyebrow}</span>
      </div>
      <h2
        className={`font-display text-3xl font-bold leading-[1.12] tracking-tight sm:text-4xl lg:text-[2.75rem] ${
          isDark ? 'text-sandal-cream' : 'text-navy'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-base leading-relaxed sm:text-[1.05rem] ${
            isDark ? 'text-sandal/80' : 'text-navy/75'
          }`}
        >
          {description}
        </p>
      )}
    </motion.div>
  );
}
