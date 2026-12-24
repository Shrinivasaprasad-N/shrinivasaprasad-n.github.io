import { Component, Suspense, type ReactNode, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import type { ByteAccessoryKey, ByteAnimationState, ByteExpression } from '../../config/byteConfig';
import { ByteCharacter, type ByteLiveRefs } from './ByteCharacter';
import { ByteFallback } from './ByteFallback';

interface ByteSceneProps {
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

class CanvasErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export default function ByteScene(props: ByteSceneProps) {
  const [webglOk, setWebglOk] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    setWebglOk(isWebGLSupported());
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const fallback = (
    <ByteFallback
      animState={props.animState}
      accessory={props.accessory}
      isTalking={props.isTalking}
      reducedMotion={props.reducedMotion}
    />
  );

  if (!webglOk) return fallback;

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <Canvas
        shadows
        dpr={[1, 2]}
        resize={{ scroll: false }}
        frameloop={tabVisible ? 'always' : 'demand'}
        camera={{ position: [0, 0.16, 4.75], fov: 35 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setWebglOk(false);
          });
          setCanvasReady(true);
        }}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: canvasReady ? 1 : 0,
          transition: 'opacity 260ms ease-out',
        }}
      >
        <hemisphereLight args={['#FFFDF8', '#1B274A', 1.45]} />
        <directionalLight position={[3.8, 5.2, 5.5]} intensity={1.95} color="#FFF9EF" castShadow />
        <directionalLight position={[-4.2, 2.8, 2.2]} intensity={1.0} color="#F3D8A8" />
        <directionalLight position={[0, 2.0, -5]} intensity={1.05} color="#FFFFFF" />
        <pointLight position={[1.4, -0.4, 3.2]} intensity={0.42} color="#F38C2B" />

        <Suspense fallback={null}>
          <ByteCharacter {...props} />
        </Suspense>

        <ContactShadows
          position={[0, -0.96, 0]}
          opacity={0.34}
          scale={3.8}
          blur={2.1}
          far={2.6}
          color="#121B35"
        />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
