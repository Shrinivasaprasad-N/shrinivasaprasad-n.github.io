import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import type { ByteAccessoryKey } from '../../config/byteConfig';

const NAVY = '#1B274A';
const NAVY_DEEP = '#121B35';
const SANDAL = '#E7D7BA';
const ORANGE = '#F38C2B';

/**
 * Slim developer collar scarf matching the portfolio's Navy / Orange identity
 * without hiding BYTE's iconic rounded silhouette and cream belly patch.
 */
export function ByteCollarScarf() {
  const tailRef = useRef<Group>(null);
  useFrame((state) => {
    if (!tailRef.current) return;
    const t = state.clock.elapsedTime;
    tailRef.current.rotation.z = -0.35 + Math.sin(t * 2.1) * 0.08;
  });

  return (
    <group position={[0, -0.56, 0.04]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.68, 0.072, 14, 42]} />
        <meshStandardMaterial color={NAVY} roughness={0.72} metalness={0.05} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.025, 0.01]}>
        <torusGeometry args={[0.692, 0.018, 10, 42]} />
        <meshStandardMaterial color={ORANGE} roughness={0.5} />
      </mesh>
      <group ref={tailRef} position={[0.48, -0.05, 0.46]}>
        <mesh position={[0.08, -0.18, 0]} rotation={[0.12, 0.2, 0.24]} castShadow>
          <boxGeometry args={[0.15, 0.36, 0.05]} />
          <meshStandardMaterial color={NAVY} roughness={0.75} />
        </mesh>
        <mesh position={[0.11, -0.3, 0.012]} rotation={[0.12, 0.2, 0.24]}>
          <boxGeometry args={[0.155, 0.045, 0.055]} />
          <meshStandardMaterial color={ORANGE} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

export function ByteAccessory({
  accessory,
  isReading,
}: {
  accessory: ByteAccessoryKey;
  isReading: boolean;
}) {
  const pageRef = useRef<Mesh>(null);
  const badgeRef = useRef<Group>(null);
  const bagRef = useRef<Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (pageRef.current && isReading) {
      pageRef.current.rotation.y = Math.sin(t * 2.5) * 0.46;
    }
    if (badgeRef.current) {
      badgeRef.current.position.y = 0.06 + Math.sin(t * 2.1) * 0.04;
      badgeRef.current.rotation.y = Math.sin(t * 1.4) * 0.16;
    }
    if (bagRef.current) {
      bagRef.current.rotation.z = Math.sin(t * 2.0) * 0.07;
    }
  });

  const showLaptop =
    accessory === 'laptop' || accessory === 'headset_laptop' || accessory === 'data_laptop';
  const showDataNodes = accessory === 'data_laptop';
  const showHeadset = accessory === 'headset_laptop';
  const showScholar = accessory === 'scholar';
  const showBag = accessory === 'shopping_bag';
  const showPlant = accessory === 'plant';
  const showHealth = accessory === 'health_badge';
  const showBasket = accessory === 'basket';

  return (
    <group>
      {/* Developer Headset (Experience) */}
      {showHeadset && (
        <group position={[0, 0.22, 0.02]}>
          <mesh position={[0, 0.08, 0]}>
            <torusGeometry args={[0.84, 0.04, 12, 34, Math.PI]} />
            <meshStandardMaterial color={NAVY} roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[-0.84, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 0.12, 20]} />
            <meshStandardMaterial color={NAVY_DEEP} roughness={0.38} metalness={0.4} />
          </mesh>
          <mesh position={[0.84, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 0.12, 20]} />
            <meshStandardMaterial color={NAVY_DEEP} roughness={0.38} metalness={0.4} />
          </mesh>
          <mesh position={[-0.9, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.03, 16]} />
            <meshStandardMaterial color={ORANGE} roughness={0.35} />
          </mesh>
          <mesh position={[0.9, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.03, 16]} />
            <meshStandardMaterial color={ORANGE} roughness={0.35} />
          </mesh>
        </group>
      )}

      {/* Miniature Navy Laptop (Experience, Skills, DataStow — offset cleanly below face/belly) */}
      {showLaptop && (
        <group position={[0.72, -0.78, 0.72]} rotation={[0.1, -0.35, 0]} scale={0.78}>
          <mesh castShadow>
            <boxGeometry args={[0.86, 0.055, 0.52]} />
            <meshStandardMaterial color={NAVY} roughness={0.32} metalness={0.5} />
          </mesh>
          <group position={[0, 0.03, -0.23]} rotation={[-0.42, 0, 0]}>
            <mesh position={[0, 0.26, 0]} castShadow>
              <boxGeometry args={[0.86, 0.52, 0.04]} />
              <meshStandardMaterial color={NAVY} roughness={0.32} metalness={0.5} />
            </mesh>
            {showDataNodes ? (
              <group position={[0, 0.26, 0.026]}>
                {[
                  [-0.22, 0.08],
                  [0, -0.04],
                  [0.22, 0.09],
                  [-0.1, -0.12],
                  [0.14, -0.1],
                ].map(([nx, ny], i) => (
                  <mesh key={i} position={[nx, ny, 0]}>
                    <sphereGeometry args={[0.036, 12, 12]} />
                    <meshStandardMaterial
                      color={i % 2 === 0 ? ORANGE : SANDAL}
                      emissive={i % 2 === 0 ? ORANGE : SANDAL}
                      emissiveIntensity={0.75}
                    />
                  </mesh>
                ))}
              </group>
            ) : (
              <mesh position={[0, 0.26, 0.025]}>
                <circleGeometry args={[0.068, 22]} />
                <meshStandardMaterial
                  color={ORANGE}
                  emissive={ORANGE}
                  emissiveIntensity={0.55}
                />
              </mesh>
            )}
          </group>
        </group>
      )}

      {/* Scholar Glasses & Open Book (Learning) */}
      {showScholar && (
        <group>
          <group position={[0, 0.2, 0.85]}>
            <mesh position={[-0.2, 0, 0]}>
              <torusGeometry args={[0.185, 0.024, 12, 26]} />
              <meshStandardMaterial color={NAVY} roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[0.2, 0, 0]}>
              <torusGeometry args={[0.185, 0.024, 12, 26]} />
              <meshStandardMaterial color={NAVY} roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.01, 0]}>
              <boxGeometry args={[0.09, 0.025, 0.025]} />
              <meshStandardMaterial color={NAVY} roughness={0.35} metalness={0.55} />
            </mesh>
          </group>

          <group position={[0.68, -0.76, 0.72]} rotation={[0.32, -0.3, 0]} scale={0.76}>
            <mesh position={[-0.2, 0, 0]} rotation={[0, 0, 0.14]} castShadow>
              <boxGeometry args={[0.38, 0.055, 0.48]} />
              <meshStandardMaterial color={NAVY} roughness={0.6} />
            </mesh>
            <mesh position={[0.2, 0, 0]} rotation={[0, 0, -0.14]} castShadow>
              <boxGeometry args={[0.38, 0.055, 0.48]} />
              <meshStandardMaterial color={NAVY} roughness={0.6} />
            </mesh>
            <mesh position={[-0.18, 0.038, 0]} rotation={[0, 0, 0.14]}>
              <boxGeometry args={[0.34, 0.03, 0.42]} />
              <meshStandardMaterial color={SANDAL} roughness={0.9} />
            </mesh>
            <mesh position={[0.18, 0.038, 0]} rotation={[0, 0, -0.14]}>
              <boxGeometry args={[0.34, 0.03, 0.42]} />
              <meshStandardMaterial color="#FAF6EE" roughness={0.9} />
            </mesh>
            <mesh ref={pageRef} position={[0, 0.058, 0]}>
              <boxGeometry args={[0.3, 0.012, 0.4]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.95} />
            </mesh>
          </group>
        </group>
      )}

      {/* Shopping Bag (FanciStore) */}
      {showBag && (
        <group ref={bagRef} position={[1.04, -0.45, 0.25]}>
          <mesh castShadow>
            <boxGeometry args={[0.4, 0.46, 0.22]} />
            <meshStandardMaterial color={SANDAL} roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.04, 0.115]}>
            <boxGeometry args={[0.26, 0.12, 0.02]} />
            <meshStandardMaterial color={ORANGE} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <torusGeometry args={[0.11, 0.022, 10, 20, Math.PI]} />
            <meshStandardMaterial color={NAVY} roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Green Plant Sprout (Raitha Rakshe) */}
      {showPlant && (
        <group position={[1.04, -0.48, 0.24]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.18, 0.13, 0.28, 18]} />
            <meshStandardMaterial color="#B86B3D" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.195, 0.185, 0.05, 18]} />
            <meshStandardMaterial color="#C87B49" roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.29, 0]}>
            <cylinderGeometry args={[0.022, 0.028, 0.3, 10]} />
            <meshStandardMaterial color="#3A7D44" roughness={0.62} />
          </mesh>
          <mesh position={[-0.12, 0.42, 0.02]} rotation={[0.15, 0, 0.85]} scale={[1.3, 0.45, 0.7]}>
            <sphereGeometry args={[0.115, 16, 12]} />
            <meshStandardMaterial color="#4C9A52" roughness={0.52} />
          </mesh>
          <mesh position={[0.13, 0.45, -0.02]} rotation={[-0.15, 0, -0.75]} scale={[1.25, 0.45, 0.65]}>
            <sphereGeometry args={[0.11, 16, 12]} />
            <meshStandardMaterial color="#5FB365" roughness={0.52} />
          </mesh>
        </group>
      )}

      {/* Minimal Healthcare Badge (RedFlow — clean & restrained) */}
      {showHealth && (
        <group ref={badgeRef} position={[-1.08, 0.06, 0.2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.23, 0.23, 0.065, 28]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.036, 0]}>
            <boxGeometry args={[0.22, 0.018, 0.072]} />
            <meshStandardMaterial color="#DC2626" roughness={0.38} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0.036, 0]}>
            <boxGeometry args={[0.22, 0.018, 0.072]} />
            <meshStandardMaterial color="#DC2626" roughness={0.38} />
          </mesh>
        </group>
      )}

      {/* Agricultural Basket (CropConnect) */}
      {showBasket && (
        <group position={[1.06, -0.5, 0.24]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.26, 0.19, 0.26, 20]} />
            <meshStandardMaterial color={SANDAL} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.25, 0.03, 10, 24]} />
            <meshStandardMaterial color={ORANGE} roughness={0.62} />
          </mesh>
          <mesh position={[-0.08, 0.18, 0.03]}>
            <sphereGeometry args={[0.085, 14, 14]} />
            <meshStandardMaterial color="#5A9A4E" roughness={0.58} />
          </mesh>
          <mesh position={[0.08, 0.19, -0.02]}>
            <sphereGeometry args={[0.08, 14, 14]} />
            <meshStandardMaterial color={ORANGE} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.22, 0.05]}>
            <sphereGeometry args={[0.07, 14, 14]} />
            <meshStandardMaterial color="#EAB308" roughness={0.55} />
          </mesh>
        </group>
      )}
    </group>
  );
}
