import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export function ByteSpeechBubble({
  visible,
  primary,
  secondary,
  side,
  onClose,
}: {
  visible: boolean;
  primary: string;
  secondary?: string;
  side: 'left' | 'right';
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {visible && primary && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.94 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className={`pointer-events-auto relative w-[min(238px,calc(100vw-32px))] rounded-2xl border border-navy/15 bg-sandal px-3.5 py-2.5 text-navy shadow-editorial-lg ${
            side === 'right' ? 'origin-bottom-right' : 'origin-bottom-left'
          }`}
        >
          {/* Orange top accent strip */}
          <span
            aria-hidden="true"
            className="absolute left-4 top-0 h-1 w-10 rounded-b-full bg-orange-accent"
          />

          <div className="flex items-start justify-between gap-2 pt-0.5">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-orange-accent">
                BYTE
              </p>
              <p className="mt-0.5 font-display text-sm font-bold leading-snug text-navy">
                {primary}
              </p>
              {secondary && (
                <p className="mt-1 text-xs leading-relaxed text-navy/80">{secondary}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close BYTE message"
              className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-navy/55 transition-colors hover:bg-navy/10 hover:text-navy"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Speech pointer directed down toward BYTE */}
          <span
            aria-hidden="true"
            className={`absolute -bottom-2 h-3.5 w-3.5 rotate-45 border-b border-r border-navy/15 bg-sandal ${
              side === 'right' ? 'right-12' : 'left-12'
            }`}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
