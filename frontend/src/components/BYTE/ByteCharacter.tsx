import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { MathUtils, Mesh, MeshPhysicalMaterial, SRGBColorSpace, type Group } from 'three';
import type { ByteAccessoryKey, ByteAnimationState, ByteExpression } from '../../config/byteConfig';
import { ByteAccessory } from './ByteAccessory';
import { ByteEmotionCues } from './ByteEmotionCues';

export interface ByteLiveRefs {
  cursor: MutableRefObject<{ x: number; y: number }>;
  flightVel: MutableRefObject<{ vx: number; vy: number; active: boolean }>;
  mouthOpenness: MutableRefObject<number>;
  blinkTrigger: MutableRefObject<number>;
}

interface ByteCharacterProps {
  animState: ByteAnimationState;
  expression: ByteExpression;
  accessory: ByteAccessoryKey;
  isTalking: boolean;
  facing: number;
  liveRefs: ByteLiveRefs;
  cursorAwareness: boolean;
  idleFrequency: number;
  scaleMultiplier: number;
  reducedMotion: boolean;
}

const BYTE_MODEL_URL = '/models/byte.glb';

interface ByteShaderUniforms {
  uBreath: { value: number };
  uWingL: { value: number };
  uWingR: { value: number };
  uWingFwdL: { value: number };
  uWingFwdR: { value: number };
  uWingTipLag: { value: number };
  uTailWag: { value: number };
  uTailPitch: { value: number };
  uTuftSwayX: { value: number };
  uTuftSwayZ: { value: number };
  uBeakFlex: { value: number };
  uSquash: { value: number };
  uBlink: { value: number };
}

/**
 * Combined GPU Vertex Deformation + Realistic Fragment Eyelid Blinking shader
 * for the exact colored byte.glb model (zero extra meshes, zero UV smearing, 120 FPS!).
 */
function applyByteShader(mat: MeshPhysicalMaterial, uniforms: ByteShaderUniforms) {
  mat.customProgramCacheKey = () => 'byte-deform-v6-symwings';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    // ── VERTEX SHADER ────────────────────────────────────────────────────────
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uBreath;
      uniform float uWingL;
      uniform float uWingR;
      uniform float uWingFwdL;
      uniform float uWingFwdR;
      uniform float uWingTipLag;
      uniform float uTailWag;
      uniform float uTailPitch;
      uniform float uTuftSwayX;
      uniform float uTuftSwayZ;
      uniform float uBeakFlex;
      uniform float uSquash;
      varying vec3 vByteLocalPos;
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 p0 = transformed;
      vByteLocalPos = p0;

      // 1. Soft volume-preserving breathing (feet anchored at y = -0.50)
      float torsoMask = smoothstep(-0.44, -0.04, p0.y) * (1.0 - smoothstep(0.16, 0.42, p0.y));
      float bellyFront = smoothstep(-0.1, 0.34, p0.z);
      transformed.x *= 1.0 + uBreath * torsoMask * 0.55;
      transformed.z += uBreath * torsoMask * bellyFront * 0.046;

      // 2. Grounded squash & stretch
      float hNorm = clamp((p0.y + 0.5), 0.0, 1.0);
      float hMask = hNorm * hNorm * (3.0 - 2.0 * hNorm);
      float sy = 1.0 + uSquash;
      float sxz = 1.0 / sqrt(max(0.76, sy));
      transformed.y = -0.5 + (transformed.y + 0.5) * mix(1.0, sy, hMask);
      transformed.x *= mix(1.0, sxz, smoothstep(0.05, 0.48, hNorm));
      transformed.z *= mix(1.0, sxz, smoothstep(0.05, 0.48, hNorm));

      // 3. Model-Left Wing (viewer's RIGHT, p0.x > 0) — ALL smoothsteps strictly edge0 < edge1!
      // Measured in byte.glb: x=[0.250,0.386], y=[-0.300,+0.058], z=[-0.011,+0.276]
      float wBaseL = smoothstep(0.24, 0.28, p0.x)
        * smoothstep(-0.335, -0.285, p0.y)
        * (1.0 - smoothstep(0.015, 0.065, p0.y))
        * smoothstep(-0.08, 0.0, p0.z)
        * (1.0 - smoothstep(0.255, 0.305, p0.z));
      float wTipL = smoothstep(0.30, 0.38, p0.x) * wBaseL;
      if (wBaseL > 0.001) {
        vec3 pivotL = vec3(0.252, -0.04, 0.14);
        vec3 relL = transformed - pivotL;
        float angL = uWingL * wBaseL + uWingTipLag * wTipL;
        float cL = cos(angL);
        float sL = sin(angL);
        vec2 rotZL = mat2(cL, -sL, sL, cL) * relL.xy;
        relL.x = rotZL.x;
        relL.y = rotZL.y;
        float cfL = cos(uWingFwdL * wBaseL);
        float sfL = sin(uWingFwdL * wBaseL);
        vec2 rotYL = mat2(cfL, -sfL, sfL, cfL) * relL.xz;
        relL.x = rotYL.x;
        relL.z = rotYL.y;
        transformed = pivotL + relL;
      }

      // 4. Model-Right Wing (viewer's LEFT, p0.x < 0) — FIXED reversed smoothstep (was undefined GLSL!)
      // Measured in byte.glb: x=[-0.365,-0.250], y=[-0.303,+0.059], z=[-0.006,+0.275]
      float wBaseR = smoothstep(0.24, 0.28, -p0.x)
        * smoothstep(-0.335, -0.285, p0.y)
        * (1.0 - smoothstep(0.015, 0.065, p0.y))
        * smoothstep(-0.08, 0.0, p0.z)
        * (1.0 - smoothstep(0.255, 0.305, p0.z));
      float wTipR = smoothstep(0.295, 0.36, -p0.x) * wBaseR;
      if (wBaseR > 0.001) {
        vec3 pivotR = vec3(-0.252, -0.04, 0.14);
        vec3 relR = transformed - pivotR;
        float angR = -uWingR * wBaseR - uWingTipLag * wTipR;
        float cR = cos(angR);
        float sR = sin(angR);
        vec2 rotZR = mat2(cR, -sR, sR, cR) * relR.xy;
        relR.x = rotZR.x;
        relR.y = rotZR.y;
        float cfR = cos(-uWingFwdR * wBaseR);
        float sfR = sin(-uWingFwdR * wBaseR);
        vec2 rotYR = mat2(cfR, -sfR, sfR, cfR) * relR.xz;
        relR.x = rotYR.x;
        relR.z = rotYR.y;
        transformed = pivotR + relR;
      }

      // 5. Tail feather wag & pitch (fixed reversed smoothstep edge0 < edge1)
      float tailMask = (1.0 - smoothstep(-0.45, -0.20, p0.z)) * (1.0 - smoothstep(0.12, 0.28, p0.y));
      float tPow = tailMask * tailMask;
      if (tPow > 0.001) {
        vec3 pivotT = vec3(0.0, -0.08, -0.2);
        vec3 relT = transformed - pivotT;
        float d = abs(relT.z);
        transformed.x = pivotT.x + relT.x + sin(uTailWag * tPow) * d * 0.85;
        transformed.y = pivotT.y + relT.y + sin(uTailPitch * tPow) * d * 0.8;
      }

      // 6. Crown feather tuft inertia spring sway
      float tuftMask = smoothstep(0.28, 0.49, p0.y);
      float tuftCurve = tuftMask * tuftMask;
      if (tuftCurve > 0.001) {
        transformed.x += uTuftSwayX * tuftCurve * 0.13;
        transformed.z += uTuftSwayZ * tuftCurve * 0.10;
      }

      // 7. Subtle eye-safe lower-beak flex (actual beak lives at y in [-0.06, +0.05])
      float beakMask = smoothstep(0.32, 0.44, p0.z)
        * (1.0 - smoothstep(0.075, 0.115, abs(p0.x)))
        * smoothstep(-0.07, -0.02, p0.y)
        * (1.0 - smoothstep(0.02, 0.055, p0.y));
      transformed.y -= uBeakFlex * beakMask * 0.028;
      transformed.z += uBeakFlex * beakMask * 0.01;
      `
    );

    // ── FRAGMENT SHADER: Realistic Curved Red Eyelid Blinking ────────────────
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uBlink;
      varying vec3 vByteLocalPos;
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      if (uBlink > 0.004 && vByteLocalPos.z > 0.25) {
        // Exact measured eye centers in glTF object space (+Z front, +Y up)
        vec2 eL = (vByteLocalPos.xy - vec2(-0.095, 0.125)) / vec2(0.082, 0.066);
        vec2 eR = (vByteLocalPos.xy - vec2(0.105, 0.135)) / vec2(0.084, 0.070);
        float dL = dot(eL, eL);
        float dR = dot(eR, eR);

        float inEye = 0.0;
        vec2 localE = vec2(0.0);
        if (dL < 1.0) {
          inEye = 1.0 - smoothstep(0.88, 0.99, dL);
          localE = eL;
        } else if (dR < 1.0) {
          inEye = 1.0 - smoothstep(0.88, 0.99, dR);
          localE = eR;
        }

        if (inEye > 0.01) {
          // Only paint over white sclera or dark pupil (never orange beak or red face!)
          float maxC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
          float minC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
          float sat = maxC > 0.01 ? (maxC - minC) / maxC : 0.0;
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          bool isEyeball = (sat < 0.45 && lum > 0.14) || (lum < 0.09 && vByteLocalPos.y < 0.165);

          if (isEyeball) {
            // Natural curved upper eyelid descending 88% + gentle lower lid rising 14%
            float arch = (1.0 - localE.x * localE.x) * 0.22;
            float upperEdge = 1.08 - uBlink * 1.88 + arch * (1.0 - uBlink);
            float lowerEdge = -1.08 + uBlink * 0.32;

            float upperMask = smoothstep(upperEdge - 0.07, upperEdge + 0.06, localE.y);
            float lowerMask = 1.0 - smoothstep(lowerEdge - 0.05, lowerEdge + 0.06, localE.y);
            float lidMask = clamp(max(upperMask, lowerMask), 0.0, 1.0) * inEye;

            // Matched cardinal-red linear eyelid color (sRGB 175,5,6 -> linear ~0.435,0.001,0.0012)
            float edgeDist = min(abs(localE.y - upperEdge), abs(localE.y - lowerEdge));
            float crease = (1.0 - smoothstep(0.0, 0.13, edgeDist)) * smoothstep(0.18, 0.75, uBlink);
            vec3 lidRed = vec3(0.435, 0.001, 0.0012) * (0.90 + 0.18 * smoothstep(-1.0, 1.0, localE.y));
            vec3 creaseDark = vec3(0.015, 0.002, 0.002);
            vec3 lidColor = mix(lidRed, creaseDark, crease * 0.88);

            diffuseColor.rgb = mix(diffuseColor.rgb, lidColor, lidMask);
          }
        }
      }
      `
    );
  };
}

function bell(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return Math.sin(c * Math.PI);
}

export function ByteCharacter({
  animState,
  expression,
  accessory,
  isTalking,
  facing,
  liveRefs,
  cursorAwareness,
  idleFrequency,
  scaleMultiplier,
  reducedMotion,
}: ByteCharacterProps) {
  const rootRef = useRef<Group>(null);
  const smoothCursor = useRef({ x: 0, y: 0 });
  const phaseRef = useRef({ prevWing: 0, wingLag: 0, prevVx: 0, tuftInertia: 0 });
  const blinkRef = useRef({
    nextAt: 2.2,
    phase: 0, // 0 idle, >0 active blink timer
    doublePending: false,
    lastTrigger: 0,
    value: 0,
  });

  const { scene } = useGLTF(BYTE_MODEL_URL);

  const uniforms = useMemo<ByteShaderUniforms>(
    () => ({
      uBreath: { value: 0 },
      uWingL: { value: 0 },
      uWingR: { value: 0 },
      uWingFwdL: { value: 0 },
      uWingFwdR: { value: 0 },
      uWingTipLag: { value: 0 },
      uTailWag: { value: 0 },
      uTailPitch: { value: 0 },
      uTuftSwayX: { value: 0 },
      uTuftSwayZ: { value: 0 },
      uBeakFlex: { value: 0 },
      uSquash: { value: 0 },
      uBlink: { value: 0 },
    }),
    []
  );

  const { preparedScene, ownedResources } = useMemo(() => {
    const clone = scene.clone(true);
    const geos: { dispose: () => void }[] = [];
    const mats: { dispose: () => void }[] = [];

    clone.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const geo = child.geometry.clone();
        if (!geo.attributes.normal) {
          geo.computeVertexNormals();
        }
        child.geometry = geo;
        geos.push(geo);

        const origMat = Array.isArray(child.material) ? child.material[0] : child.material;
        const baseMap =
          origMat && 'map' in origMat ? (origMat as { map: MeshPhysicalMaterial['map'] }).map : null;
        if (baseMap) {
          baseMap.colorSpace = SRGBColorSpace;
          baseMap.needsUpdate = true;
        }

        const mat = new MeshPhysicalMaterial({
          map: baseMap,
          color: '#FFFFFF',
          roughness: 0.42,
          metalness: 0.03,
          sheen: 0.36,
          sheenRoughness: 0.56,
          sheenColor: '#FFA190',
          clearcoat: 0.16,
          clearcoatRoughness: 0.48,
        });
        applyByteShader(mat, uniforms);
        child.material = mat;
        mats.push(mat);
      }
    });

    return { preparedScene: clone, ownedResources: { geos, mats } };
  }, [scene, uniforms]);

  useEffect(() => {
    return () => {
      ownedResources.geos.forEach((g) => g.dispose());
      ownedResources.mats.forEach((m) => m.dispose());
    };
  }, [ownedResources]);

  useFrame((state, rawDelta) => {
    // Frame-rate-independent clamp for silky 60/120/144Hz monitors
    const delta = Math.min(rawDelta, 0.033);
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-8.5 * delta);
    const fastDamp = 1 - Math.exp(-15 * delta);

    if (!rootRef.current) return;

    // ── Realistic Blink Controller (runs even while perched still!) ──────────
    const b = blinkRef.current;
    if (liveRefs.blinkTrigger.current !== b.lastTrigger) {
      b.lastTrigger = liveRefs.blinkTrigger.current;
      b.phase = 0.001;
    }

    let targetBlink = 0;
    if (animState === 'sleeping' || expression === 'sleepy') {
      targetBlink = 1.0;
      b.phase = 0;
    } else if (!reducedMotion) {
      if (b.phase > 0) {
        b.phase += delta;
        // Realistic asymmetric blink curve: quick snap close (65ms), brief hold (25ms), smooth open (115ms)
        if (b.phase < 0.065) {
          targetBlink = b.phase / 0.065;
        } else if (b.phase < 0.095) {
          targetBlink = 1.0;
        } else if (b.phase < 0.215) {
          const p = (b.phase - 0.095) / 0.12;
          targetBlink = 1.0 - p * p * (3 - 2 * p);
        } else {
          b.phase = 0;
          if (b.doublePending) {
            b.doublePending = false;
            b.nextAt = t + 0.18;
          } else {
            b.nextAt = t + 2.3 + Math.random() * 2.8;
            b.doublePending = Math.random() < 0.24;
          }
        }
      } else if (t >= b.nextAt) {
        b.phase = 0.001;
      }

      if (b.phase === 0 && (expression === 'sad' || animState === 'thoughtful')) {
        targetBlink = 0.22; // gentle half-lid pensive gaze
      }
    }
    uniforms.uBlink.value = MathUtils.lerp(uniforms.uBlink.value, targetBlink, 1 - Math.exp(-26 * delta));

    if (reducedMotion) {
      rootRef.current.position.y = MathUtils.lerp(rootRef.current.position.y, -0.02, damp);
      rootRef.current.rotation.y = MathUtils.lerp(rootRef.current.rotation.y, facing, damp);
      rootRef.current.rotation.x = MathUtils.lerp(rootRef.current.rotation.x, 0, damp);
      rootRef.current.rotation.z = MathUtils.lerp(rootRef.current.rotation.z, 0, damp);
      uniforms.uWingL.value = MathUtils.lerp(uniforms.uWingL.value, 0, damp);
      uniforms.uWingR.value = MathUtils.lerp(uniforms.uWingR.value, 0, damp);
      uniforms.uSquash.value = MathUtils.lerp(uniforms.uSquash.value, 0, damp);
      uniforms.uBeakFlex.value = MathUtils.lerp(uniforms.uBeakFlex.value, 0, damp);
      return;
    }

    // Smooth cursor tracking directly from mutable ref
    const targetCx = cursorAwareness ? liveRefs.cursor.current.x : 0;
    const targetCy = cursorAwareness ? liveRefs.cursor.current.y : 0;
    smoothCursor.current.x = MathUtils.lerp(smoothCursor.current.x, targetCx, 1 - Math.exp(-7.5 * delta));
    smoothCursor.current.y = MathUtils.lerp(smoothCursor.current.y, targetCy, 1 - Math.exp(-7.5 * delta));

    const vel = liveRefs.flightVel.current;
    const speed = Math.hypot(vel.vx, vel.vy);
    const vxNorm = MathUtils.clamp(vel.vx / 620, -1, 1);
    const vyNorm = MathUtils.clamp(vel.vy / 460, -1, 1);
    const isAirborne = vel.active || animState === 'flying';

    // Inertial crown tuft lag
    const accelX = (vxNorm - phaseRef.current.prevVx) / Math.max(delta, 0.008);
    phaseRef.current.prevVx = vxNorm;
    phaseRef.current.tuftInertia = MathUtils.lerp(
      phaseRef.current.tuftInertia,
      MathUtils.clamp(-accelX * 0.03 - vxNorm * 0.44, -0.68, 0.68),
      1 - Math.exp(-6 * delta)
    );

    const freq = Math.max(0.5, idleFrequency);
    const breathWave = Math.sin(t * 2.0 * freq);
    const lookCycle = bell(((t * 0.14 * freq) % 1) * 1.6 - 0.3);
    const tiltCycle = bell((((t * 0.1 * freq) + 0.35) % 1) * 1.8 - 0.4);
    const perkCycle = bell((((t * 0.08 * freq) + 0.68) % 1) * 2.4 - 0.7);

    // Calm perched idle posture (quietly breathing, blinking & subtle glances)
    let posY = breathWave * 0.025;
    let rotY = facing + smoothCursor.current.x * 0.34 + lookCycle * Math.sin(t * 0.85) * 0.18;
    let rotX = smoothCursor.current.y * 0.12;
    let rotZ = Math.sin(t * 1.0) * 0.018 + tiltCycle * 0.055;

    let breath = breathWave * 0.055;
    let squash = breathWave * 0.02;
    let wingL = 0.04 + breathWave * 0.035 + perkCycle * 0.08;
    let wingR = 0.04 + breathWave * 0.035 + perkCycle * 0.08;
    let wingFwdL = 0;
    let wingFwdR = 0;
    let tailWag = Math.sin(t * 1.9) * 0.12 + perkCycle * Math.sin(t * 8.5) * 0.1;
    let tailPitch = 0.03 + perkCycle * 0.08;
    let tuftX = Math.sin(t * 2.1) * 0.12 + phaseRef.current.tuftInertia;
    let tuftZ = Math.cos(t * 1.7) * 0.07 + vyNorm * 0.22;
    let beakFlex = 0;

    // Emotional layers
    if (expression === 'happy') {
      tailPitch += 0.16;
      tailWag += Math.sin(t * 5.2) * 0.14;
      wingL += 0.08;
      wingR += 0.08;
    } else if (expression === 'excited') {
      tailPitch += 0.22;
      tailWag += Math.sin(t * 8.5) * 0.2;
      wingL += 0.18;
      wingR += 0.18;
    } else if (expression === 'curious') {
      rotZ += 0.09;
    } else if (expression === 'confused') {
      rotZ -= 0.09;
    } else if (expression === 'sad') {
      rotX += 0.09;
      wingL -= 0.18;
      wingR -= 0.18;
      tailPitch -= 0.22;
    } else if (expression === 'angry') {
      rotX += 0.07;
      squash -= 0.03;
      tailPitch += 0.2;
    } else if (expression === 'surprised') {
      squash += 0.06;
      wingL += 0.26;
      wingR += 0.26;
    }

    // During flight: ANIMATE ONLY THE WINGS (body & legs stay completely stable!)
    // Smooth, subtle directional rotation gives BYTE a cute, lively flight feel.
    if (isAirborne) {
      const flapSpeed = 16.5 + Math.min(5.5, speed / 120);
      const phase = t * flapSpeed;
      // Physically believable asymmetric bird wingbeat (snappy power downstroke, smooth feathered recovery)
      const flap = Math.sin(phase) + 0.18 * Math.sin(phase * 2.0 - 0.55);

      posY = 0;
      breath = 0;
      squash = 0;
      tailWag = 0;
      tailPitch = 0;
      tuftX = 0;
      tuftZ = 0;
      beakFlex = 0;

      // Cute, lively, smooth directional rotation following travel direction
      rotZ = -vxNorm * 0.22;
      rotX = 0.07 + vyNorm * 0.13;
      rotY = vxNorm * 0.44;

      // Wing-only hinge flapping + subtle aerodynamic sweep
      wingL = 0.18 + flap * 0.78;
      wingR = 0.18 + flap * 0.78;
      wingFwdL = Math.cos(phase) * 0.16;
      wingFwdR = Math.cos(phase) * 0.16;
    } else if (animState === 'landing') {
      posY = -0.09;
      squash = -0.13;
      wingL = 0.42;
      wingR = 0.42;
      tuftZ = 0.3;
    } else if (animState === 'walking') {
      const hop = Math.abs(Math.sin(t * 7.2));
      posY = hop * 0.2 - 0.03;
      rotZ = Math.sin(t * 7.2) * 0.08;
      squash = hop * 0.08 - 0.04;
      wingL = 0.22 + hop * 0.18;
      wingR = 0.22 + hop * 0.18;
    } else if (animState === 'thinking') {
      rotZ = 0.11 + Math.sin(t * 1.4) * 0.02;
      rotX = -0.04;
      wingR = 0.46;
      wingFwdR = 0.36;
    } else if (animState === 'talking' || isTalking) {
      const liveMouth = liveRefs.mouthOpenness.current;
      const pulse = liveMouth > 0.01 ? liveMouth : Math.abs(Math.sin(t * 11.5)) * 0.55;
      posY = Math.sin(t * 4.2) * 0.025 + pulse * 0.025;
      rotY = smoothCursor.current.x * 0.15;
      rotX = 0.025 + Math.sin(t * 3.6) * 0.035;
      rotZ = Math.sin(t * 2.6) * 0.038;
      wingL = 0.16 + Math.sin(t * 5.8) * 0.14;
      wingR = 0.18 + Math.cos(t * 5.5) * 0.14;
      wingFwdL = 0.2;
      wingFwdR = 0.22;
      squash = pulse * 0.035;
      beakFlex = pulse;
    } else if (animState === 'pointing') {
      rotZ = 0.07;
      wingL = 0.46 + Math.sin(t * 3.8) * 0.07;
      wingFwdL = 0.28;
    } else if (animState === 'waving') {
      rotY = 0;
      rotZ = Math.sin(t * 6.0) * 0.07;
      wingR = 0.48 + Math.sin(t * 10.5) * 0.26;
      wingFwdR = 0.2;
      tailWag = Math.sin(t * 6.5) * 0.22;
    } else if (animState === 'coding') {
      rotX = 0.11 + Math.sin(t * 10) * 0.012;
      wingL = 0.15 + Math.sin(t * 14) * 0.07;
      wingR = 0.15 + Math.cos(t * 14) * 0.07;
      wingFwdL = 0.32;
      wingFwdR = 0.32;
    } else if (animState === 'reading') {
      rotX = 0.13;
      rotY = facing + Math.sin(t * 1.0) * 0.1;
      wingL = 0.1;
      wingR = 0.1;
      wingFwdL = 0.24;
      wingFwdR = 0.24;
    } else if (animState === 'celebrating') {
      const hop = Math.abs(Math.sin(t * 6.6));
      posY = hop * 0.28;
      rotY = facing + Math.sin(t * 4.4) * 0.28;
      squash = hop * 0.1 - 0.04;
      wingL = 0.56 + Math.sin(t * 13) * 0.2;
      wingR = 0.56 + Math.sin(t * 13) * 0.2;
      tailWag = Math.sin(t * 13) * 0.32;
      tailPitch = 0.28;
    } else if (animState === 'sleeping') {
      posY = -0.07 + Math.sin(t * 0.9) * 0.018;
      rotX = 0.16;
      rotZ = 0.1;
      squash = -0.04 + Math.sin(t * 0.9) * 0.018;
      wingL = -0.14;
      wingR = -0.14;
      tailPitch = -0.2;
      tuftZ = 0.18;
      breath = Math.sin(t * 0.9) * 0.055;
    }

    // Feathery wingtip secondary lag
    const wingVel = (wingL - phaseRef.current.prevWing) / Math.max(delta, 0.008);
    phaseRef.current.prevWing = wingL;
    phaseRef.current.wingLag = MathUtils.lerp(
      phaseRef.current.wingLag,
      MathUtils.clamp(-wingVel * 0.045, -0.28, 0.28),
      1 - Math.exp(-10 * delta)
    );

    // Slightly softer damp when airborne so wingbeat feels snappy & body stays crisp
    const wingLerp = isAirborne ? fastDamp : damp;
    const bodyDamp = isAirborne ? 1 - Math.exp(-10 * delta) : damp;

    rootRef.current.position.y = MathUtils.lerp(rootRef.current.position.y, posY, bodyDamp);
    rootRef.current.rotation.y = MathUtils.lerp(rootRef.current.rotation.y, rotY, isAirborne ? 1 - Math.exp(-6.5 * delta) : damp);
    rootRef.current.rotation.x = MathUtils.lerp(rootRef.current.rotation.x, rotX, isAirborne ? 1 - Math.exp(-6.5 * delta) : damp);
    rootRef.current.rotation.z = MathUtils.lerp(rootRef.current.rotation.z, rotZ, isAirborne ? 1 - Math.exp(-6.5 * delta) : damp);
    rootRef.current.scale.setScalar(MathUtils.lerp(rootRef.current.scale.x, scaleMultiplier, damp));

    uniforms.uBreath.value = MathUtils.lerp(uniforms.uBreath.value, breath, isAirborne ? fastDamp : damp);
    uniforms.uSquash.value = MathUtils.lerp(uniforms.uSquash.value, squash, fastDamp);
    uniforms.uWingL.value = MathUtils.lerp(uniforms.uWingL.value, wingL, wingLerp);
    uniforms.uWingR.value = MathUtils.lerp(uniforms.uWingR.value, wingR, wingLerp);
    uniforms.uWingFwdL.value = MathUtils.lerp(uniforms.uWingFwdL.value, wingFwdL, wingLerp);
    uniforms.uWingFwdR.value = MathUtils.lerp(uniforms.uWingFwdR.value, wingFwdR, wingLerp);
    uniforms.uWingTipLag.value = phaseRef.current.wingLag;
    uniforms.uTailWag.value = MathUtils.lerp(uniforms.uTailWag.value, tailWag, isAirborne ? fastDamp : damp);
    uniforms.uTailPitch.value = MathUtils.lerp(uniforms.uTailPitch.value, tailPitch, isAirborne ? fastDamp : damp);
    uniforms.uTuftSwayX.value = MathUtils.lerp(uniforms.uTuftSwayX.value, tuftX, isAirborne ? fastDamp : damp);
    uniforms.uTuftSwayZ.value = MathUtils.lerp(uniforms.uTuftSwayZ.value, tuftZ, isAirborne ? fastDamp : damp);
    uniforms.uBeakFlex.value = MathUtils.lerp(uniforms.uBeakFlex.value, beakFlex, fastDamp);
  });

  return (
    <group ref={rootRef} position={[0, -0.04, 0]}>
      <primitive object={preparedScene} scale={1.92} position={[0, 0.06, 0]} />
      <ByteEmotionCues animState={animState} expression={expression} reducedMotion={reducedMotion} />
      <ByteAccessory accessory={accessory} isReading={animState === 'reading'} />
    </group>
  );
}

useGLTF.preload(BYTE_MODEL_URL);
