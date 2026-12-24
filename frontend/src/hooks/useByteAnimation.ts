import { useCallback, useEffect, useRef, useState } from 'react';
import type { ByteAnimationState } from '../config/byteConfig';
import type { ByteAnimationToggles } from '../types';

const STATE_PRIORITY: Record<ByteAnimationState, number> = {
  sleeping: 0,
  idle: 1,
  thoughtful: 2,
  thinking: 2,
  reading: 2,
  coding: 2,
  walking: 3,
  pointing: 3,
  waving: 4,
  talking: 5,
  landing: 5,
  celebrating: 6,
  flying: 7,
};

/**
 * Conflict-free 13-state animation controller for BYTE.
 * Respects per-state admin toggles and prevents overlapping animation conflicts.
 */
export function useByteAnimation(enableIdle: boolean, toggles?: ByteAnimationToggles) {
  const [animState, setAnimState] = useState<ByteAnimationState>('idle');
  const [isTalking, setIsTalking] = useState(false);
  const revertTimerRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);
  const currentRef = useRef<ByteAnimationState>('idle');
  const togglesRef = useRef(toggles);
  togglesRef.current = toggles;

  const clearTimers = () => {
    if (revertTimerRef.current) {
      window.clearTimeout(revertTimerRef.current);
      revertTimerRef.current = null;
    }
  };

  const resetInactivityTimer = useCallback(() => {
    if (sleepTimerRef.current) {
      window.clearTimeout(sleepTimerRef.current);
    }
    if (!enableIdle || togglesRef.current?.sleeping === false) return;
    sleepTimerRef.current = window.setTimeout(() => {
      if (currentRef.current === 'idle') {
        currentRef.current = 'sleeping';
        setAnimState('sleeping');
      }
    }, 55000);
  }, [enableIdle]);

  const setStateSafe = useCallback(
    (
      next: ByteAnimationState,
      options?: { force?: boolean; durationMs?: number; revertTo?: ByteAnimationState }
    ) => {
      // Honor admin per-state animation toggles
      const resolvedNext =
        togglesRef.current && togglesRef.current[next] === false ? 'idle' : next;

      const current = currentRef.current;
      if (
        !options?.force &&
        STATE_PRIORITY[resolvedNext] < STATE_PRIORITY[current] &&
        current !== 'sleeping'
      ) {
        return;
      }

      clearTimers();
      currentRef.current = resolvedNext;
      setAnimState(resolvedNext);
      resetInactivityTimer();

      if (options?.durationMs && options.durationMs > 0) {
        const rawTarget = options.revertTo ?? 'idle';
        const target =
          togglesRef.current && togglesRef.current[rawTarget] === false ? 'idle' : rawTarget;
        revertTimerRef.current = window.setTimeout(() => {
          currentRef.current = target;
          setAnimState(target);
        }, options.durationMs);
      }
    },
    [resetInactivityTimer]
  );

  useEffect(() => {
    const wake = () => {
      if (currentRef.current === 'sleeping') {
        currentRef.current = 'idle';
        setAnimState('idle');
      }
      resetInactivityTimer();
    };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
    resetInactivityTimer();

    return () => {
      clearTimers();
      if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [resetInactivityTimer]);

  return { animState, setStateSafe, isTalking, setIsTalking };
}
