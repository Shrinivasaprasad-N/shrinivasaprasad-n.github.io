import type { ByteAccessoryKey, ByteAnimationState } from '../../config/byteConfig';

/**
 * Upgraded Angry Birds Red-inspired SVG fallback for WebGL-unavailable
 * devices or visitors with prefers-reduced-motion enabled.
 */
export function ByteFallback({
  animState,
  accessory,
  isTalking,
  reducedMotion,
}: {
  animState: ByteAnimationState;
  accessory: ByteAccessoryKey;
  isTalking: boolean;
  reducedMotion: boolean;
}) {
  const showGlasses = accessory === 'scholar';
  const bounceClass = reducedMotion
    ? ''
    : animState === 'celebrating'
      ? 'animate-bounce'
      : '';

  return (
    <div className={`flex h-full w-full items-center justify-center ${bounceClass}`}>
      <svg viewBox="0 0 180 180" className="h-full w-full drop-shadow-xl" role="img" aria-label="BYTE developer bird mascot">
        <ellipse cx="90" cy="158" rx="44" ry="9" fill="#121B35" fillOpacity="0.24" />
        {/* Classic fanned black tail */}
        <path d="M28 106 L52 98 L48 112 Z" fill="#1B1E28" />
        <path d="M22 92 L50 96 L46 104 Z" fill="#1B1E28" />
        {/* Swept dual red crown tuft */}
        <path d="M88 42 C82 14, 102 10, 102 40" fill="#D62828" />
        <path d="M98 44 C112 20, 128 28, 110 48" fill="#A61B1B" />
        {/* Layered short red wings */}
        <ellipse cx="38" cy="100" rx="14" ry="26" transform="rotate(18 38 100)" fill="#A61B1B" />
        <ellipse cx="142" cy="100" rx="14" ry="26" transform="rotate(-18 142 100)" fill="#A61B1B" />
        {/* Round cardinal red body */}
        <ellipse cx="90" cy="100" rx="52" ry="52" fill="#D62828" />
        {/* Cream belly */}
        <ellipse cx="90" cy="126" rx="36" ry="24" fill="#F0E2C8" />
        {/* Slim Navy & Orange scarf collar */}
        <path d="M44 126 Q90 142 136 126 L133 135 Q90 150 47 135 Z" fill="#1B274A" />
        <path d="M47 132 Q90 146 133 132" stroke="#F38C2B" strokeWidth="2.5" fill="none" />
        {/* Close-set big expressive eyes */}
        <circle cx="74" cy="84" r="14" fill="#FFFFFF" />
        <circle cx="106" cy="84" r="14" fill="#FFFFFF" />
        <circle cx="76" cy="84" r="5.5" fill="#141928" />
        <circle cx="104" cy="84" r="5.5" fill="#141928" />
        <circle cx="78" cy="81" r="2" fill="#FFFFFF" />
        <circle cx="106" cy="81" r="2" fill="#FFFFFF" />
        {/* Signature THICK black angled eyebrows */}
        <rect x="52" y="62" width="38" height="10" rx="4" transform="rotate(18 71 67)" fill="#15171E" />
        <rect x="90" y="62" width="38" height="10" rx="4" transform="rotate(-18 109 67)" fill="#15171E" />
        {showGlasses && (
          <g fill="none" stroke="#1B274A" strokeWidth="3">
            <circle cx="74" cy="84" r="16" />
            <circle cx="106" cy="84" r="16" />
          </g>
        )}
        {/* Prominent golden-orange triangular beak */}
        <polygon points="74,98 106,98 90,118" fill="#F7A41D" />
        <polygon points="79,110 101,110 90,122" fill={isTalking ? '#DF7D18' : '#C96D12'} />
        {/* Orange feet */}
        <ellipse cx="73" cy="152" rx="11" ry="5" fill="#DF7D18" />
        <ellipse cx="107" cy="152" rx="11" ry="5" fill="#DF7D18" />
      </svg>
    </div>
  );
}
