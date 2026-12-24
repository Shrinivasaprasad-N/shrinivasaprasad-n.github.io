import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ByteSettings as ByteSettingsType } from '../../types';
import {
  BYTE_SECTIONS,
  DEFAULT_BYTE_SETTINGS,
  PROJECT_ACCESSORY_MAP,
  type ByteAccessoryKey,
  type ByteExpression,
} from '../../config/byteConfig';
import { useActiveSection } from '../../hooks/useActiveSection';
import { useByteAnimation } from '../../hooks/useByteAnimation';
import type { ByteLiveRefs } from './ByteCharacter';
import { ByteFallback } from './ByteFallback';
import { ByteInteractionPanel } from './ByteInteractionPanel';
import { ByteSettings } from './ByteSettings';
import { ByteSpeechBubble } from './ByteSpeechBubble';

const ByteScene = lazy(() => import('./ByteScene'));

export interface ByteExternalEvent {
  type: 'contact-focus' | 'contact-success';
  nonce: number;
}

interface AnchorPos {
  x: number;
  y: number;
}

type SideZone = 'left' | 'right';

/**
 * Scales BYTE proportionally across ALL viewports (320px mobile -> 4K desktop).
 */
function computeSizePx(vw: number, characterScale: number): number {
  if (vw < 420) return Math.round(Math.max(60, Math.min(76, vw * 0.185)));
  if (vw < 640) return Math.round(Math.max(74, Math.min(90, vw * 0.165)));
  if (vw < 1024) return Math.round(Math.max(92, Math.min(112, vw * 0.13)));
  return Math.round(Math.min(vw * 0.22, 132 * Math.max(0.7, characterScale)));
}

/**
 * Safe outer side-zone horizontal bounds fallback (0%-30% left or 70%-100% right).
 */
function getSideZoneBounds(vw: number, sizePx: number, zone: SideZone): { minX: number; maxX: number } {
  const outerMaxPad = Math.max(6, Math.min(Math.round(vw * 0.03), 44));
  const innerZoneGap = Math.min(12, Math.max(0, Math.round(vw * 0.015)));

  if (zone === 'left') {
    const hardMax = Math.max(4, Math.floor(vw * 0.30 - sizePx));
    const maxX = Math.max(4, Math.min(hardMax, vw * 0.30 - sizePx - innerZoneGap));
    const minX = Math.min(maxX, Math.max(4, Math.min(outerMaxPad, hardMax - 4)));
    return { minX: Math.max(4, minX), maxX: Math.max(4, maxX) };
  }

  const hardMin = Math.min(vw - sizePx - 4, Math.ceil(vw * 0.70));
  const minX = Math.min(vw - sizePx - 4, Math.max(hardMin, vw * 0.70 + innerZoneGap));
  const maxX = Math.max(minX, Math.min(vw - sizePx - 4, vw - sizePx - outerMaxPad));
  return { minX: Math.max(4, minX), maxX: Math.max(minX, maxX) };
}

/**
 * Computes a SAFE perch on the top-right side of the Hero/profile container:
 * - Visible, naturally seated on/beside the container border
 * - Never overlaps the profile image, name, heading, text, or buttons
 */
function computeHeroProfilePerch(
  vw: number,
  vh: number,
  sizePx: number
): (AnchorPos & { zone: SideZone }) | null {
  const el = document.querySelector('[data-byte-perch="hero-profile"]') as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  // Visible in viewport check
  if (r.width < 120 || r.height < 120) return null;
  if (r.bottom < 100 || r.top > vh - 70) return null;

  const navFloor = 72;
  const footSit = Math.round(sizePx * 0.13);

  // Preferred 1 (desktop wide): Sit cleanly on top of the right-side upper rim,
  // offset slightly right so 100% of body stays outside the profile photo!
  if (r.top - sizePx + footSit >= navFloor) {
    const onCornerX = Math.min(vw - sizePx - 12, Math.max(12, Math.round(r.right - sizePx * 0.78)));
    return {
      x: onCornerX,
      y: Math.round(r.top - sizePx + footSit),
      zone: 'right',
    };
  }

  // Preferred 2 (slightly scrolled or shorter laptop viewport):
  // Sit strictly OUTSIDE the right border with a small visual gap (zero overlap!)
  if (vw - r.right >= sizePx + 14) {
    return {
      x: Math.round(Math.min(vw - sizePx - 10, r.right + 10)),
      y: Math.round(Math.max(navFloor, Math.min(vh - sizePx - 28, r.top + 8))),
      zone: 'right',
    };
  }

  // Fallback for narrow screens when top edge is close to navbar:
  return {
    x: Math.max(8, Math.min(vw - sizePx - 8, Math.round(r.right - sizePx))),
    y: Math.max(navFloor, Math.round(r.top - sizePx + footSit)),
    zone: 'right',
  };
}

/**
 * Calculates a STRICTLY OUTSIDE perch position adjacent to the nearest visible
 * portfolio container — sitting cleanly on its top edge or immediately beside its
 * outer left/right border with a small visual gap, NEVER inside overlapping content!
 */
function computeSafeContainerPerch(
  currentX: number,
  currentY: number,
  vw: number,
  vh: number,
  sizePx: number,
  preferredZone?: SideZone
): AnchorPos & { zone: SideZone } {
  // If Hero profile card is clearly visible, honor its dedicated top-right perch!
  const heroPerch = computeHeroProfilePerch(vw, vh, sizePx);
  if (heroPerch && window.scrollY < Math.max(160, vh * 0.42)) {
    return heroPerch;
  }

  const navFloor = 72;
  const bottomLimit = vw < 640 ? vh - sizePx - 68 : vh - sizePx - 28;
  const footSit = Math.round(sizePx * 0.12);
  const gap = 10;

  const candidates = Array.from(
    document.querySelectorAll('main article, main .rounded-2xl, main .rounded-xl, main form, #resume [data-byte-perch]')
  ) as HTMLElement[];

  interface Slot {
    x: number;
    y: number;
    zone: SideZone;
    score: number;
  }

  const slots: Slot[] = [];
  const birdCx = currentX + sizePx / 2;
  const birdCy = currentY + sizePx / 2;

  for (const el of candidates) {
    if (el.closest('[role="dialog"]') || el.closest('[data-byte-ui="true"]')) continue;
    // Skip decorative offset frame behind hero portrait
    if (el.getAttribute('aria-hidden') === 'true') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 150 || r.height < 80) continue;
    if (r.bottom < navFloor + 40 || r.top > vh - 60) continue;
    if (r.right < 80 || r.left > vw - 80) continue;

    const cardDist = Math.hypot((r.left + r.right) / 2 - birdCx, (r.top + r.bottom) / 2 - birdCy);

    // 1. RIGHT outside edge (with visual gap, completely outside container!)
    if (vw - r.right >= sizePx + gap + 6) {
      const x = Math.round(Math.min(vw - sizePx - 8, r.right + gap));
      const y = Math.round(Math.max(navFloor, Math.min(bottomLimit, r.top + 8)));
      slots.push({
        x,
        y,
        zone: 'right',
        score: cardDist + (preferredZone === 'right' ? -120 : 0) - 40,
      });
    }

    // 2. LEFT outside edge (with visual gap, completely outside container!)
    if (r.left >= sizePx + gap + 6) {
      const x = Math.round(Math.max(8, r.left - sizePx - gap));
      const y = Math.round(Math.max(navFloor, Math.min(bottomLimit, r.top + 8)));
      slots.push({
        x,
        y,
        zone: 'left',
        score: cardDist + (preferredZone === 'left' ? -120 : 0) - 30,
      });
    }

    // 3. TOP edge perch (sitting directly ON upper rim, 100% body ABOVE interior content!)
    if (r.top - sizePx + footSit >= navFloor && r.top <= vh - 80) {
      const y = Math.round(r.top - sizePx + footSit);
      const rightCornerX = Math.round(Math.max(8, Math.min(vw - sizePx - 8, r.right - sizePx - 14)));
      const leftCornerX = Math.round(Math.max(8, Math.min(vw - sizePx - 8, r.left + 14)));
      const rightZone: SideZone = rightCornerX + sizePx / 2 >= vw * 0.5 ? 'right' : 'left';
      const leftZone: SideZone = leftCornerX + sizePx / 2 < vw * 0.5 ? 'left' : 'right';

      slots.push({
        x: rightCornerX,
        y,
        zone: rightZone,
        score: cardDist + (preferredZone === rightZone ? -100 : 0),
      });
      if (r.width >= sizePx * 2.6) {
        slots.push({
          x: leftCornerX,
          y,
          zone: leftZone,
          score: cardDist + (preferredZone === leftZone ? -100 : 0) + 12,
        });
      }
    }

    // 4. BOTTOM edge outside (strictly below container with small visual gap!)
    if (r.bottom + gap <= bottomLimit && r.bottom >= navFloor + 40) {
      const y = Math.round(r.bottom + gap);
      const x = Math.round(Math.max(8, Math.min(vw - sizePx - 8, r.right - sizePx - 16)));
      slots.push({
        x,
        y,
        zone: x + sizePx / 2 >= vw * 0.5 ? 'right' : 'left',
        score: cardDist + 95,
      });
    }
  }

  // Strictly avoid center 30%–70% when outer side slots exist!
  const outerSlots = slots.filter(
    (s) => s.x + sizePx <= vw * 0.30 + 6 || s.x >= vw * 0.70 - 6
  );
  const chosenPool = outerSlots.length > 0 ? outerSlots : slots;

  if (chosenPool.length > 0) {
    chosenPool.sort((a, b) => a.score - b.score);
    const best = chosenPool[0];
    return { x: best.x, y: best.y, zone: best.zone };
  }

  // Pure outer side-zone fallback (never center 30%–70%)
  const zone: SideZone = preferredZone || (currentX + sizePx / 2 < vw * 0.5 ? 'left' : 'right');
  const { minX, maxX } = getSideZoneBounds(vw, sizePx, zone);
  const x = Math.round(minX + (maxX - minX) * 0.5);
  const y = Math.max(navFloor, Math.min(bottomLimit, Math.round(vh * 0.72 - sizePx / 2)));
  return { x, y, zone };
}

/**
 * Default calm resting spot on the safe right side (never covering forms/resume/content).
 */
function getDefaultRestPos(vw: number, vh: number, sizePx: number): AnchorPos & { zone: SideZone } {
  const heroPerch = computeHeroProfilePerch(vw, vh, sizePx);
  if (heroPerch && window.scrollY < Math.max(160, vh * 0.42)) {
    return heroPerch;
  }

  const { minX, maxX } = getSideZoneBounds(vw, sizePx, 'right');
  const x = Math.round(minX + (maxX - minX) * 0.62);
  const bottomPad = vw < 640 ? 68 : 30;
  const minY = Math.max(76, Math.round(vh * 0.16));
  const y = Math.max(minY, Math.round(vh - sizePx - bottomPad));
  return { x, y, zone: 'right' };
}

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, option, [contenteditable="true"], [contenteditable=""], form, button, a, label, summary, [role="button"], [role="dialog"], [role="tab"], [role="menuitem"], #resume, object, embed, iframe, [data-byte-ui="true"]'
    )
  );
}

function isFormOrResumeFocused(): boolean {
  const active = document.activeElement;
  if (!active || active === document.body) return false;
  return Boolean(
    active.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], form, #resume, object, embed, iframe'
    )
  );
}

export function ByteController({
  settings: rawSettings,
  externalEvent,
}: {
  settings?: ByteSettingsType;
  externalEvent?: ByteExternalEvent | null;
}) {
  const settings = useMemo(() => rawSettings || DEFAULT_BYTE_SETTINGS, [rawSettings]);
  const { activeSection, activeProjectSlug } = useActiveSection();
  const { animState, setStateSafe, isTalking, setIsTalking } = useByteAnimation(
    settings.enableIdle,
    settings.animations
  );

  const [hidden, setHidden] = useState(false);
  const [ttsMuted, setTtsMuted] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [perchMode, setPerchMode] = useState<'flying' | 'perched'>('perched');
  const [activeZone, setActiveZone] = useState<SideZone | 'air'>('right');
  const [isInteracting, setIsInteracting] = useState(false);
  const [sideIsLeft, setSideIsLeft] = useState(false);
  const [openBelow, setOpenBelow] = useState(false);
  const [expression, setExpression] = useState<ByteExpression>('confident');
  const [contactToast, setContactToast] = useState<{ visible: boolean; text: string }>({
    visible: false,
    text: '',
  });

  const [vp, setVp] = useState<{ w: number; h: number }>(() => {
    if (typeof window === 'undefined') return { w: 1440, h: 900 };
    return { w: window.innerWidth, h: window.innerHeight };
  });
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const reducedMotion = motionPaused;

  const sizePx = useMemo(
    () => computeSizePx(vp.w, settings.characterScale),
    [vp.w, settings.characterScale]
  );
  const movementMode = settings.movementMode || 'flight';

  // ── 120 FPS Zero-Rerender Physics Refs ────────────────────────────────────
  const wrapperRef = useRef<HTMLDivElement>(null);
  const initialRest = useMemo(
    () => getDefaultRestPos(vp.w, vp.h, sizePx),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const posRef = useRef<AnchorPos>({ x: initialRest.x, y: initialRest.y });
  const velRef = useRef({ vx: 0, vy: 0 });
  const targetRef = useRef<AnchorPos>({ x: initialRest.x, y: initialRest.y });
  const modeRef = useRef<'flying' | 'landing-flight' | 'perched'>('perched');
  const restZoneRef = useRef<SideZone>('right');
  const settleAtRef = useRef<number>(0);
  const interactingRef = useRef(false);
  const heroInViewRef = useRef(false);
  const cursorScreenRef = useRef<{ x: number; y: number }>({ x: vp.w / 2, y: vp.h / 2 });

  const cursorRef = useRef({ x: 0, y: 0 });
  const flightVelRef = useRef({ vx: 0, vy: 0, active: false });
  const mouthOpennessRef = useRef(0);
  const blinkTriggerRef = useRef(0);
  const liveRefs = useMemo<ByteLiveRefs>(
    () => ({
      cursor: cursorRef,
      flightVel: flightVelRef,
      mouthOpenness: mouthOpennessRef,
      blinkTrigger: blinkTriggerRef,
    }),
    []
  );

  const toastTimerRef = useRef<number | null>(null);
  const focusOutTimerRef = useRef<number | null>(null);

  const stateRefs = useRef({
    vp,
    sizePx,
    movementMode,
    reducedMotion,
    panelOpen,
    hidden,
    enabled: settings.enabled,
    enableFlying: settings.animations?.flying !== false,
    activeSection,
    activeProjectSlug,
  });

  stateRefs.current = {
    vp,
    sizePx,
    movementMode,
    reducedMotion,
    panelOpen,
    hidden,
    enabled: settings.enabled,
    enableFlying: settings.animations?.flying !== false,
    activeSection,
    activeProjectSlug,
  };

  useEffect(() => {
    let nextExpr: ByteExpression = 'confident';
    if (activeSection === 'projects' && activeProjectSlug) {
      if (activeProjectSlug === 'fancistore') nextExpr = 'happy';
      else if (activeProjectSlug === 'datastow') nextExpr = 'thinking';
      else if (activeProjectSlug === 'raitha-rakshe') nextExpr = 'excited';
      else if (activeProjectSlug === 'redflow') nextExpr = 'sad';
      else if (activeProjectSlug === 'cropconnect') nextExpr = 'happy';
    } else if (activeSection === 'about' || activeSection === 'learning') {
      nextExpr = 'curious';
    } else if (activeSection === 'philosophy') {
      nextExpr = 'excited';
    } else if (activeSection === 'contact') {
      nextExpr = 'happy';
    }
    setExpression(nextExpr);
  }, [activeSection, activeProjectSlug]);

  // Smoothly send BYTE back to its safe default resting position
  const returnToDefaultRest = (setStateSafeFn: typeof setStateSafe) => {
    const s = stateRefs.current;
    const def = getDefaultRestPos(s.vp.w, s.vp.h, s.sizePx);
    restZoneRef.current = def.zone;
    targetRef.current = { x: def.x, y: def.y };
    settleAtRef.current = 0;
    const dist = Math.hypot(def.x - posRef.current.x, def.y - posRef.current.y);
    if (dist > 10 && !s.reducedMotion && s.movementMode === 'flight' && s.enableFlying) {
      modeRef.current = 'landing-flight';
      setStateSafeFn('flying', { force: true });
    } else {
      posRef.current = { x: def.x, y: def.y };
      velRef.current = { vx: 0, vy: 0 };
      flightVelRef.current = { vx: 0, vy: 0, active: false };
      modeRef.current = 'perched';
      setActiveZone(def.zone);
      setPerchMode('perched');
      setStateSafeFn('idle', { force: true });
    }
  };

  // Trigger smooth flight directly to the Hero/profile container top-right perch
  const flyToHeroProfile = (setStateSafeFn: typeof setStateSafe) => {
    const s = stateRefs.current;
    if (s.panelOpen || s.hidden || s.reducedMotion || !s.enabled || !s.enableFlying || s.movementMode !== 'flight') {
      return;
    }
    const heroPerch = computeHeroProfilePerch(s.vp.w, s.vp.h, s.sizePx);
    if (!heroPerch) return;
    restZoneRef.current = heroPerch.zone;
    targetRef.current = { x: heroPerch.x, y: heroPerch.y };
    settleAtRef.current = 0;
    const dist = Math.hypot(heroPerch.x - posRef.current.x, heroPerch.y - posRef.current.y);
    if (dist > 8) {
      modeRef.current = 'landing-flight';
      setStateSafeFn('flying', { force: true });
    } else {
      posRef.current = { x: heroPerch.x, y: heroPerch.y };
      modeRef.current = 'perched';
      flightVelRef.current = { vx: 0, vy: 0, active: false };
      setActiveZone('right');
      setPerchMode('perched');
    }
  };

  // ── Popup Close: Click Anywhere Outside + Escape Key ──────────────────────
  useEffect(() => {
    if (!panelOpen) return;

    const closePopup = () => {
      setPanelOpen(false);
      setIsTalking(false);
      mouthOpennessRef.current = 0;
      setExpression('confident');
      setStateSafe('idle', { force: true });
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (target instanceof Element) {
        // Clicking inside the popup OR on BYTE's own toggle button must NOT close it here
        if (target.closest('[data-byte-panel="true"]') || target.closest('[data-byte-trigger="true"]')) {
          return;
        }
      }
      closePopup();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePopup();
      }
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [panelOpen, setIsTalking, setStateSafe]);
  useEffect(() => {
    if (!settings.enabled || hidden) return;
    const checkHeroEntry = () => {
      const heroEl = document.querySelector('[data-byte-perch="hero-profile"]');
      if (!heroEl) return;
      const r = heroEl.getBoundingClientRect();
      const inView = r.bottom > 100 && r.top < window.innerHeight - 70;
      const nearTop = window.scrollY < Math.max(160, window.innerHeight * 0.42);
      if (inView && (!heroInViewRef.current || nearTop)) {
        const wasOut = !heroInViewRef.current;
        heroInViewRef.current = true;
        if (wasOut && !interactingRef.current && !isFormOrResumeFocused()) {
          flyToHeroProfile(setStateSafe);
        }
      } else if (!inView && heroInViewRef.current) {
        heroInViewRef.current = false;
      }
    };

    const timer = window.setTimeout(checkHeroEntry, 350);
    window.addEventListener('scroll', checkHeroEntry, { passive: true });
    window.addEventListener('resize', checkHeroEntry, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', checkHeroEntry);
      window.removeEventListener('resize', checkHeroEntry);
    };
  }, [settings.enabled, hidden, setStateSafe]);

  // ── 120 FPS Continuous Critically-Damped Spring Physics Loop ──────────────
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let prevSideLeft = false;
    let prevOpenBelow = false;
    let prevModeLabel: 'flying' | 'perched' = 'perched';
    let prevZoneLabel: SideZone | 'air' = 'right';

    const updateDom = () => {
      const { x, y } = posRef.current;
      const { vp: v, sizePx: sz } = stateRefs.current;
      if (wrapperRef.current) {
        wrapperRef.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      }
      const isLeft = x + sz / 2 < v.w * 0.5;
      if (isLeft !== prevSideLeft) {
        prevSideLeft = isLeft;
        setSideIsLeft(isLeft);
      }
      const shouldOpenBelow = y < Math.min(340, v.h * 0.42);
      if (shouldOpenBelow !== prevOpenBelow) {
        prevOpenBelow = shouldOpenBelow;
        setOpenBelow(shouldOpenBelow);
      }
    };

    updateDom();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.025);
      lastTime = now;

      const s = stateRefs.current;
      if (!s.enabled || s.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Subtle eye/head gaze toward cursor (ZERO movement trigger on mousemove!)
      const cx = posRef.current.x + s.sizePx / 2;
      const cy = posRef.current.y + s.sizePx / 2;
      cursorRef.current.x = Math.max(-1, Math.min(1, (cursorScreenRef.current.x - cx) / (s.vp.w * 0.52)));
      cursorRef.current.y = Math.max(-1, Math.min(1, (cursorScreenRef.current.y - cy) / (s.vp.h * 0.52)));

      if (s.reducedMotion || s.movementMode !== 'flight' || !s.enableFlying) {
        const def = getDefaultRestPos(s.vp.w, s.vp.h, s.sizePx);
        posRef.current = { x: def.x, y: def.y };
        targetRef.current = { x: def.x, y: def.y };
        velRef.current = { vx: 0, vy: 0 };
        modeRef.current = 'perched';
        restZoneRef.current = def.zone;
        flightVelRef.current = { vx: 0, vy: 0, active: false };
      } else if (!s.panelOpen) {
        // After a scroll/click flight settles -> glide to safe OUTSIDE container perch!
        if (modeRef.current === 'flying' && settleAtRef.current > 0 && now >= settleAtRef.current) {
          const midX = posRef.current.x + s.sizePx / 2;
          const prefer: SideZone =
            midX < s.vp.w * 0.44 ? 'left' : midX > s.vp.w * 0.56 ? 'right' : 'right';
          const perch = computeSafeContainerPerch(
            posRef.current.x,
            posRef.current.y,
            s.vp.w,
            s.vp.h,
            s.sizePx,
            prefer
          );
          restZoneRef.current = perch.zone;
          targetRef.current = { x: perch.x, y: perch.y };
          modeRef.current = 'landing-flight';
        }
      }

      // Critically-damped spring physics (120Hz silky smooth, zero bounce jitter!)
      const stiffness = modeRef.current === 'landing-flight' ? 16.5 : 13.0;
      const damping = modeRef.current === 'landing-flight' ? 7.6 : 6.4;

      const dx = targetRef.current.x - posRef.current.x;
      const dy = targetRef.current.y - posRef.current.y;
      const dist = Math.hypot(dx, dy);

      if (modeRef.current === 'perched' && dist < 2) {
        velRef.current.vx = 0;
        velRef.current.vy = 0;
        flightVelRef.current = { vx: 0, vy: 0, active: false };
      } else {
        const ax = dx * stiffness - velRef.current.vx * damping;
        const ay = dy * stiffness - velRef.current.vy * damping;
        velRef.current.vx += ax * dt;
        velRef.current.vy += ay * dt;
        posRef.current.x += velRef.current.vx * dt;
        posRef.current.y += velRef.current.vy * dt;

        // Keep strictly visible inside viewport
        posRef.current.x = Math.max(4, Math.min(s.vp.w - s.sizePx - 4, posRef.current.x));
        posRef.current.y = Math.max(68, Math.min(s.vp.h - s.sizePx - 10, posRef.current.y));

        const speed = Math.hypot(velRef.current.vx, velRef.current.vy);

        if (modeRef.current === 'landing-flight' && dist < 8 && speed < 44) {
          posRef.current.x = targetRef.current.x;
          posRef.current.y = targetRef.current.y;
          velRef.current.vx = 0;
          velRef.current.vy = 0;
          modeRef.current = 'perched';
          flightVelRef.current = { vx: 0, vy: 0, active: false };
          blinkTriggerRef.current += 1;

          // Subtle idle ONLY while perched (breathing, blinking, tiny head tilt)
          setStateSafe('idle', { force: true });
        } else {
          // Continuously flap BOTH wings whenever flying or not perched!
          flightVelRef.current = {
            vx: velRef.current.vx,
            vy: velRef.current.vy,
            active: modeRef.current !== 'perched' && !s.panelOpen && !s.reducedMotion,
          };
        }
      }

      const nowMode: 'flying' | 'perched' = modeRef.current === 'perched' ? 'perched' : 'flying';
      if (nowMode !== prevModeLabel) {
        prevModeLabel = nowMode;
        setPerchMode(nowMode);
        if (nowMode === 'flying' && !s.panelOpen) {
          setStateSafe('flying', { force: true });
        }
      }

      const nowZone: SideZone | 'air' = nowMode === 'perched' ? restZoneRef.current : 'air';
      if (nowZone !== prevZoneLabel) {
        prevZoneLabel = nowZone;
        setActiveZone(nowZone);
      }

      updateDom();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [setStateSafe]);

  // ── Strict Triggers: Scroll, Non-Interactive Click, & Hero Entry ──────────
  useEffect(() => {
    const startFlightTo = (tx: number, ty: number, durationMs: number) => {
      const s = stateRefs.current;
      if (
        s.panelOpen ||
        s.hidden ||
        s.reducedMotion ||
        s.movementMode !== 'flight' ||
        !s.enableFlying ||
        !s.enabled ||
        interactingRef.current ||
        isFormOrResumeFocused()
      ) {
        return;
      }

      const clampedX = Math.max(8, Math.min(s.vp.w - s.sizePx - 8, tx));
      const clampedY = Math.max(72, Math.min(s.vp.h - s.sizePx - 18, ty));
      targetRef.current = { x: clampedX, y: clampedY };
      settleAtRef.current = performance.now() + durationMs;
      if (modeRef.current !== 'flying') {
        modeRef.current = 'flying';
        setStateSafe('flying', { force: true });
      }
    };

    // Mousemove: subtle gaze only — NEVER triggers flight or movement!
    const onMouseMove = (e: MouseEvent) => {
      cursorScreenRef.current.x = e.clientX;
      cursorScreenRef.current.y = e.clientY;
    };

    // Click: non-interactive surface clicks fly across viewport then perch cleanly outside container
    const onClick = (e: MouseEvent) => {
      const s = stateRefs.current;
      if (s.panelOpen || s.hidden || !s.enabled) return;

      if (isInteractiveElement(e.target)) {
        if (e.target instanceof Element && e.target.closest('[data-byte-ui="true"]')) {
          return;
        }
        // Same-page section navigation links (e.g. clicking "Home" / "Projects" in navbar)
        // should let scroll/Hero entry guide BYTE naturally instead of locking it at bottom-right.
        if (
          e.target instanceof Element &&
          e.target.closest('a[href^="#"]') &&
          !e.target.closest('#resume')
        ) {
          return;
        }
        interactingRef.current = true;
        setIsInteracting(true);
        returnToDefaultRest(setStateSafe);
        if (focusOutTimerRef.current) window.clearTimeout(focusOutTimerRef.current);
        focusOutTimerRef.current = window.setTimeout(() => {
          if (!isFormOrResumeFocused()) {
            interactingRef.current = false;
            setIsInteracting(false);
          }
        }, 450);
        return;
      }

      const offsetX = (Math.random() < 0.5 ? -1 : 1) * Math.min(72, s.sizePx * 0.55);
      const tx = e.clientX - s.sizePx / 2 + offsetX;
      const ty = e.clientY - s.sizePx / 2 - s.sizePx * 0.15;
      startFlightTo(tx, ty, 900);
    };

    // Scroll: smooth flight across viewport, then safe outside container perch
    let lastScrollY = window.scrollY;
    let lastScrollTrigger = 0;
    const onScroll = () => {
      const s = stateRefs.current;
      const now = performance.now();
      if (
        s.panelOpen ||
        s.hidden ||
        interactingRef.current ||
        isFormOrResumeFocused() ||
        !s.enabled ||
        s.reducedMotion ||
        !s.enableFlying ||
        s.movementMode !== 'flight'
      ) {
        lastScrollY = window.scrollY;
        return;
      }

      // If Hero/profile is back at top, let Hero entry fly directly to its top-right perch!
      const heroPerch = computeHeroProfilePerch(s.vp.w, s.vp.h, s.sizePx);
      if (heroPerch && window.scrollY < Math.max(140, s.vp.h * 0.32)) {
        lastScrollY = window.scrollY;
        flyToHeroProfile(setStateSafe);
        return;
      }

      const deltaY = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;

      if (now - lastScrollTrigger > 420) {
        lastScrollTrigger = now;
        const goingDown = deltaY >= 0;
        const nextZone: SideZone = restZoneRef.current === 'left' ? 'right' : 'left';
        const flightX =
          Math.random() < 0.45
            ? s.vp.w * (0.18 + Math.random() * 0.64) - s.sizePx / 2
            : getSideZoneBounds(s.vp.w, s.sizePx, nextZone).minX;
        const flightY = goingDown
          ? Math.max(76, s.vp.h * (0.22 + Math.random() * 0.34))
          : Math.max(76, s.vp.h * (0.18 + Math.random() * 0.3));
        startFlightTo(flightX, flightY, 1000);
      } else if (modeRef.current === 'flying') {
        settleAtRef.current = now + 900;
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      const s = stateRefs.current;
      if (s.hidden || !s.enabled) return;
      if (
        e.target instanceof Element &&
        e.target.closest(
          'input, textarea, select, [contenteditable="true"], [contenteditable=""], form, #resume, object, embed, iframe'
        )
      ) {
        if (focusOutTimerRef.current) window.clearTimeout(focusOutTimerRef.current);
        interactingRef.current = true;
        setIsInteracting(true);
        returnToDefaultRest(setStateSafe);
      }
    };

    const onFocusOut = () => {
      if (focusOutTimerRef.current) window.clearTimeout(focusOutTimerRef.current);
      focusOutTimerRef.current = window.setTimeout(() => {
        if (!isFormOrResumeFocused()) {
          interactingRef.current = false;
          setIsInteracting(false);
        }
      }, 150);
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setVp({ w, h });
      const newSize = computeSizePx(w, settings.characterScale);

      const perch = computeSafeContainerPerch(
        posRef.current.x,
        posRef.current.y,
        w,
        h,
        newSize,
        restZoneRef.current
      );
      posRef.current = { x: perch.x, y: perch.y };
      targetRef.current = { x: perch.x, y: perch.y };
      velRef.current = { vx: 0, vy: 0 };
      flightVelRef.current = { vx: 0, vy: 0, active: false };
      modeRef.current = 'perched';
      restZoneRef.current = perch.zone;
      setPerchMode('perched');
      setActiveZone(perch.zone);
    };

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setOsReducedMotion(mq.matches);
    onMotion();

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('click', onClick, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('focusin', onFocusIn, true);
    window.addEventListener('focusout', onFocusOut, true);
    window.addEventListener('resize', onResize, { passive: true });
    mq.addEventListener('change', onMotion);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('focusin', onFocusIn, true);
      window.removeEventListener('focusout', onFocusOut, true);
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMotion);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (focusOutTimerRef.current) window.clearTimeout(focusOutTimerRef.current);
    };
  }, [setStateSafe, settings.characterScale]);

  // Contact form reaction (celebrate ONLY on actual submission success!)
  useEffect(() => {
    if (!externalEvent || !settings.enabled || hidden) return;
    if (externalEvent.type === 'contact-focus') {
      interactingRef.current = true;
      setIsInteracting(true);
      returnToDefaultRest(setStateSafe);
      setExpression('attentive');
    } else if (externalEvent.type === 'contact-success') {
      blinkTriggerRef.current += 1;
      setExpression('excited');
      setStateSafe('celebrating', { force: true, durationMs: 3200, revertTo: 'idle' });
      setContactToast({
        visible: true,
        text: settings.messages.contactSuccess || 'Awesome! Your message has been sent!',
      });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setContactToast({ visible: false, text: '' });
      }, 4500);
    }
  }, [externalEvent, hidden, setStateSafe, settings.enabled, settings.messages.contactSuccess]);

  const { accessory, facing } = useMemo<{ accessory: ByteAccessoryKey; facing: number }>(() => {
    if (activeSection === 'projects' && activeProjectSlug) {
      const pConf = PROJECT_ACCESSORY_MAP[activeProjectSlug];
      const allowed = settings.accessories[activeProjectSlug] !== false;
      return {
        accessory: allowed && pConf ? pConf.accessory : 'scarf',
        facing: sideIsLeft ? 0.28 : -0.28,
      };
    }
    const meta = BYTE_SECTIONS[activeSection];
    return {
      accessory: meta.accessory,
      facing: sideIsLeft ? 0.28 : -0.28,
    };
  }, [activeProjectSlug, activeSection, settings.accessories, sideIsLeft]);

  const contextLabel =
    activeSection === 'projects' && activeProjectSlug
      ? PROJECT_ACCESSORY_MAP[activeProjectSlug]?.label || activeProjectSlug
      : BYTE_SECTIONS[activeSection].label;

  if (!settings.enabled) return null;

  const handleTogglePanel = () => {
    if (!settings.interactiveMode) return;
    blinkTriggerRef.current += 1;
    setContactToast({ visible: false, text: '' });
    setPanelOpen((prev) => {
      const next = !prev;
      if (next) {
        modeRef.current = 'perched';
        flightVelRef.current = { vx: 0, vy: 0, active: false };
        targetRef.current = { ...posRef.current };
        setPerchMode('perched');
        setActiveZone(restZoneRef.current);
        setExpression('happy');
        setStateSafe('waving', { force: true, durationMs: 1000, revertTo: 'idle' });
      } else {
        setExpression('confident');
        setIsTalking(false);
        mouthOpennessRef.current = 0;
        setStateSafe('idle', { force: true });
      }
      return next;
    });
  };

  return (
    <>
      <ByteSettings
        hidden={hidden}
        ttsMuted={ttsMuted}
        motionPaused={motionPaused}
        onToggleHidden={() => {
          setHidden((h) => !h);
          setPanelOpen(false);
          setContactToast({ visible: false, text: '' });
        }}
        onToggleMute={() => setTtsMuted((m) => !m)}
        onToggleMotion={() => setMotionPaused((p) => !p)}
      />

      {!hidden && (
        <div
          ref={wrapperRef}
          data-byte-ui="true"
          data-byte-section={activeSection}
          data-byte-project={activeProjectSlug || ''}
          data-byte-state={animState}
          data-byte-mode={perchMode}
          data-byte-zone={activeZone}
          data-byte-interacting={String(isInteracting)}
          data-byte-reduced={String(reducedMotion)}
          data-byte-os-reduced={String(osReducedMotion)}
          className="pointer-events-none fixed left-0 top-0 z-40 will-change-transform"
          style={{
            width: `${sizePx}px`,
            height: `${sizePx}px`,
            transform: `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`,
          }}
        >
          {/* Floating On-Demand Panel & Hover Context Chip */}
          <div
            data-byte-ui="true"
            className={`pointer-events-none absolute flex flex-col gap-2 ${
              openBelow ? 'top-[calc(100%+8px)]' : 'bottom-[calc(100%+8px)]'
            } ${sideIsLeft ? 'left-0 items-start' : 'right-0 items-end'}`}
          >
            <ByteInteractionPanel
              open={panelOpen}
              activeSection={activeSection}
              activeProjectSlug={activeProjectSlug}
              settings={settings}
              ttsMuted={ttsMuted}
              onClose={() => {
                setPanelOpen(false);
                setIsTalking(false);
                mouthOpennessRef.current = 0;
                setExpression('confident');
                setStateSafe('idle', { force: true });
              }}
              onRequestAnimation={(state, expr, dur) => {
                if (expr) setExpression(expr);
                setStateSafe(state, { force: true, durationMs: dur, revertTo: 'idle' });
              }}
              onSpeakingChange={(speaking, openAmt) => {
                setIsTalking(speaking);
                mouthOpennessRef.current = openAmt;
              }}
            />

            {!panelOpen && contactToast.visible && (
              <ByteSpeechBubble
                visible={contactToast.visible}
                primary={contactToast.text}
                side={sideIsLeft ? 'left' : 'right'}
                onClose={() => setContactToast({ visible: false, text: '' })}
              />
            )}

            <AnimatePresence>
              {!panelOpen && !contactToast.visible && hovered && (
                <motion.div
                  initial={{ opacity: 0, y: 5, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.94 }}
                  transition={{ duration: 0.18 }}
                  className="whitespace-nowrap rounded-full border border-orange-accent/50 bg-navy/95 px-3 py-1 font-mono text-[10px] font-semibold text-sandal-cream shadow-lg backdrop-blur-sm"
                >
                  <span className="text-orange-accent">{contextLabel}</span> · Click to ask
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3D Interactive BYTE Button */}
          <button
            type="button"
            data-byte-ui="true"
            data-byte-trigger="true"
            onClick={handleTogglePanel}
            onMouseEnter={() => {
              setHovered(true);
              blinkTriggerRef.current += 1;
            }}
            onMouseLeave={() => setHovered(false)}
            aria-label={panelOpen ? 'Close BYTE guide' : `Click BYTE to explore ${contextLabel}`}
            title={`Click BYTE to explore ${contextLabel}`}
            className="pointer-events-auto relative block h-full w-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-accent focus-visible:ring-offset-2"
          >
            <Suspense
              fallback={
                <ByteFallback
                  animState={animState}
                  accessory={accessory}
                  isTalking={isTalking}
                  reducedMotion={reducedMotion}
                />
              }
            >
              <ByteScene
                animState={animState}
                expression={expression}
                accessory={accessory}
                isTalking={isTalking}
                facing={facing}
                liveRefs={liveRefs}
                cursorAwareness={settings.cursorAwareness !== false}
                idleFrequency={settings.idleFrequency ?? 1.0}
                scaleMultiplier={1}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </button>
        </div>
      )}
    </>
  );
}
