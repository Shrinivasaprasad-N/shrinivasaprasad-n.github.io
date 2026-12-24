import { useEffect, useState } from 'react';
import { BYTE_SECTION_ORDER, type ByteSectionId } from '../config/byteConfig';

const PROJECT_SLUGS = ['fancistore', 'datastow', 'raitha-rakshe', 'redflow', 'cropconnect'];

/**
 * Reliable viewport-center scroll-spy tracking both active sections and
 * individual project cards (handles tall sections better than IO thresholds alone).
 */
export function useActiveSection() {
  const [activeSection, setActiveSection] = useState<ByteSectionId>('home');
  const [activeProjectSlug, setActiveProjectSlug] = useState<string | null>(null);

  useEffect(() => {
    let raf = 0;

    const compute = () => {
      raf = 0;
      const pivotY = window.innerHeight * 0.42;

      // 1. Determine active section containing viewport pivot (or closest above it)
      let currentSec: ByteSectionId = 'home';
      for (const id of BYTE_SECTION_ORDER) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= pivotY) {
          currentSec = id;
        }
      }

      // 2. If inside projects section, determine exact active project card
      let currentProj: string | null = null;
      if (currentSec === 'projects') {
        let bestDist = Infinity;
        for (const slug of PROJECT_SLUGS) {
          const card = document.getElementById(`project-${slug}`);
          if (!card) continue;
          const rect = card.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
          const center = rect.top + rect.height / 2;
          const dist = Math.abs(center - pivotY);
          if (dist < bestDist) {
            bestDist = dist;
            currentProj = slug;
          }
        }
      }

      setActiveSection((prev) => (prev === currentSec ? prev : currentSec));
      setActiveProjectSlug((prev) => (prev === currentProj ? prev : currentProj));
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return { activeSection, activeProjectSlug };
}
