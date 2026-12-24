import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import type { ByteAnimationState, ByteExpression } from '../../config/byteConfig';

const ORANGE = '#F38C2B';
const SANDAL = '#E7D7BA';
const NAVY = '#1B274A';
const GOLD = '#F9C74F';

/**
 * Subtle, tasteful 3D floating emotion cues orbiting cleanly ABOVE BYTE's crown.
 * Zero obstruction of BYTE's real colored face/eyes/beak!
 * Pre-allocated static meshes — zero geometry created per frame.
 */
export function ByteEmotionCues({
  animState,
  expression,
  reducedMotion,
}: {
  animState: ByteAnimationState;
  expression: ByteExpression;
  reducedMotion: boolean;
}) {
  const sleepRef = useRef<Group>(null);
  const thinkRef = useRef<Group>(null);
  const sparkRef = useRef<Group>(null);
  const alertRef = useRef<Group>(null);
  const puffRef = useRef<Group>(null);
  const q1Ref = useRef<Mesh>(null);

  const showSleep = animState === 'sleeping' || expression === 'sleepy';
  const showThink = !showSleep && (animState === 'thinking' || expression === 'thinking');
  const showCelebrate =
    !showSleep &&
    (animState === 'celebrating' || expression === 'excited' || expression === 'happy');
  const showSurprise = !showSleep && expression === 'surprised';
  const showCurious =
    !showSleep && !showThink && (expression === 'curious' || expression === 'confused');
  const showAngry = !showSleep && expression === 'angry';

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;

    if (sleepRef.current && showSleep) {
      sleepRef.current.children.forEach((child, i) => {
        const phase = (t * 0.55 + i * 0.33) % 1;
        child.position.y = phase * 0.58;
        child.position.x = Math.sin(phase * Math.PI * 2) * 0.08 + i * 0.09;
        const s = Math.sin(phase * Math.PI) * (0.65 + i * 0.25);
        child.scale.setScalar(Math.max(0.01, s));
      });
    }

    if (thinkRef.current && showThink) {
      thinkRef.current.children.forEach((child, i) => {
        const bob = Math.sin(t * 3.2 + i * 0.9) * 0.035;
        child.position.y = i * 0.13 + bob;
        const pulse = 0.85 + Math.sin(t * 3.2 + i * 0.9) * 0.2;
        child.scale.setScalar(pulse);
      });
    }

    if (sparkRef.current && showCelebrate) {
      sparkRef.current.rotation.y = t * 1.4;
      sparkRef.current.children.forEach((child, i) => {
        const pulse = 0.6 + Math.abs(Math.sin(t * 4.5 + i * 1.2)) * 0.7;
        child.scale.setScalar(pulse);
        child.position.y = Math.sin(t * 3.0 + i * 1.5) * 0.1;
      });
    }

    if (alertRef.current && showSurprise) {
      const pulse = 1 + Math.sin(t * 9) * 0.16;
      alertRef.current.scale.setScalar(pulse);
    }

    if (q1Ref.current && showCurious) {
      q1Ref.current.rotation.z = Math.sin(t * 2.8) * 0.18;
      q1Ref.current.position.y = 1.24 + Math.sin(t * 3.2) * 0.05;
    }

    if (puffRef.current && showAngry) {
      puffRef.current.children.forEach((child, i) => {
        const phase = (t * 1.4 + i * 0.5) % 1;
        child.position.y = phase * 0.36;
        const s = Math.sin(phase * Math.PI) * 1.1;
        child.scale.setScalar(Math.max(0.01, s));
      });
    }
  });

  return (
    <group>
      {/* Sleeping rising orbs (Zzz mood) */}
      <group ref={sleepRef} position={[0.42, 0.92, 0.15]} visible={showSleep}>
        <mesh>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color={SANDAL} emissive={SANDAL} emissiveIntensity={0.3} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.25} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.1, 12, 12]} />
          <meshStandardMaterial color={NAVY} roughness={0.5} />
        </mesh>
      </group>

      {/* Thinking bubble dots */}
      <group ref={thinkRef} position={[0.52, 0.88, 0.18]} visible={showThink}>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshStandardMaterial color={SANDAL} roughness={0.5} />
        </mesh>
        <mesh position={[0.12, 0.13, 0]}>
          <sphereGeometry args={[0.072, 12, 12]} />
          <meshStandardMaterial color={SANDAL} roughness={0.5} />
        </mesh>
        <mesh position={[0.25, 0.28, 0]}>
          <sphereGeometry args={[0.11, 14, 14]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.22} />
        </mesh>
      </group>

      {/* Celebrating / Excited / Happy sparkles */}
      <group ref={sparkRef} position={[0, 1.15, 0]} visible={showCelebrate}>
        {[0, 1, 2, 3].map((i) => {
          const angle = (i / 4) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(angle) * 0.72, 0, Math.sin(angle) * 0.45]}>
              <octahedronGeometry args={[0.085, 0]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? ORANGE : GOLD}
                emissive={i % 2 === 0 ? ORANGE : GOLD}
                emissiveIntensity={0.65}
              />
            </mesh>
          );
        })}
      </group>

      {/* Surprised exclamation diamond */}
      <group ref={alertRef} position={[0.45, 1.18, 0.15]} visible={showSurprise}>
        <mesh position={[0, 0.14, 0]}>
          <capsuleGeometry args={[0.045, 0.2, 6, 12]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, -0.07, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Curious / Confused subtle tilted diamond dot */}
      <mesh ref={q1Ref} position={[0.46, 1.24, 0.12]} visible={showCurious}>
        <torusGeometry args={[0.1, 0.032, 10, 20, Math.PI * 1.4]} />
        <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.35} />
      </mesh>

      {/* Angry tiny steam puffs */}
      <group ref={puffRef} position={[-0.45, 0.96, 0.05]} visible={showAngry}>
        <mesh>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#FFFFFF" transparent opacity={0.85} />
        </mesh>
        <mesh position={[0.88, 0, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#FFFFFF" transparent opacity={0.85} />
        </mesh>
      </group>
    </group>
  );
}
