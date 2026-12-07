import {useMemo} from 'react';
import {rand} from '../anim';
import {Box} from '../scenes/props';

/** 3 AM dorm room: cool blue night, rain on the window, warm desk lamp, laptop on the desk.
 *  Character stands at about (-0.12, 0.35, 0) behind the desk. */
export const DormSet: React.FC<{f: number}> = ({f}) => {
  // ---- rain behind the window
  const rain = useMemo(
    () => Array.from({length: 70}, (_, i) => ({x: -1.15 + rand(i) * 1.2, z: -1.05 - rand(i * 3) * 0.9, o: rand(i * 7) * 3, s: 0.09 + rand(i * 5) * 0.05})),
    [],
  );
  const lights = useMemo(() => Array.from({length: 16}, (_, i) => i), []);

  // window opening in the back wall (z = -0.9)
  const wx0 = -1.1, wx1 = -0.1, wy0 = 1.3, wy1 = 2.3;
  const WALL = '#38457A';

  return (
    <>
      <color attach="background" args={['#0a1226']} />
      <fog attach="fog" args={['#0d1830', 4, 9]} />

      <ambientLight intensity={0.7} color="#4a62a8" />
      <hemisphereLight args={['#5a78c8', '#1a130f', 0.7]} />
      <directionalLight
        position={[-2.5, 3.5, -4]}
        intensity={1.1}
        color="#7f9fff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
      />
      {/* desk lamp + laptop glow */}
      <pointLight position={[0.85, 1.35, 0.25]} intensity={9} distance={4} decay={2} color="#ffb058" />
      <pointLight position={[0.2, 1.1, 0.25]} intensity={3} distance={2.2} decay={2} color="#8fd0ff" />

      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#3a2c25" roughness={0.9} />
      </mesh>

      {/* back wall with a window hole */}
      <Box p={[(-4 + wx0) / 2, 1.7, -0.9]} s={[wx0 + 4, 3.4, 0.1]} c={WALL} />
      <Box p={[(4 + wx1) / 2, 1.7, -0.9]} s={[4 - wx1, 3.4, 0.1]} c={WALL} />
      <Box p={[(wx0 + wx1) / 2, (3.4 + wy1) / 2, -0.9]} s={[wx1 - wx0, 3.4 - wy1, 0.1]} c={WALL} />
      <Box p={[(wx0 + wx1) / 2, wy0 / 2, -0.9]} s={[wx1 - wx0, wy0, 0.1]} c={WALL} />
      {/* window frame + cross */}
      {[
        [[(wx0 + wx1) / 2, wy0, -0.84], [wx1 - wx0 + 0.1, 0.07, 0.08]],
        [[(wx0 + wx1) / 2, wy1, -0.84], [wx1 - wx0 + 0.1, 0.07, 0.08]],
        [[wx0, (wy0 + wy1) / 2, -0.84], [0.07, wy1 - wy0, 0.08]],
        [[wx1, (wy0 + wy1) / 2, -0.84], [0.07, wy1 - wy0, 0.08]],
        [[(wx0 + wx1) / 2, (wy0 + wy1) / 2, -0.86], [0.04, wy1 - wy0, 0.04]],
        [[(wx0 + wx1) / 2, (wy0 + wy1) / 2, -0.86], [wx1 - wx0, 0.04, 0.04]],
      ].map(([p, s], i) => (
        <Box key={i} p={p as [number, number, number]} s={s as [number, number, number]} c="#C9C2B4" />
      ))}
      {/* sill */}
      <Box p={[(wx0 + wx1) / 2, wy0 - 0.05, -0.78]} s={[wx1 - wx0 + 0.25, 0.05, 0.22]} c="#C9C2B4" />

      {/* outside: night city */}
      <mesh position={[0, 2, -3.2]}>
        <planeGeometry args={[12, 8]} />
        <meshBasicMaterial color="#0e1d42" />
      </mesh>
      {[-2.2, -1.5, -0.9, -0.3, 0.4].map((x, i) => {
        const h = 1.8 + rand(i * 4) * 1.6;
        return (
          <group key={i} position={[x, h / 2, -2.6 - rand(i) * 0.4]}>
            <mesh>
              <boxGeometry args={[0.55, h, 0.3]} />
              <meshBasicMaterial color="#0a1430" />
            </mesh>
            {Array.from({length: 10}, (_, j) =>
              rand(i * 31 + j) > 0.45 ? (
                <mesh key={j} position={[-0.15 + (j % 3) * 0.15, -h / 2 + 0.4 + Math.floor(j / 3) * 0.32, 0.16]}>
                  <planeGeometry args={[0.06, 0.09]} />
                  <meshBasicMaterial color="#ffcf7a" toneMapped={false} />
                </mesh>
              ) : null,
            )}
          </group>
        );
      })}
      {rain.map((r, i) => {
        const y = 2.6 - ((f * r.s + r.o) % 1.6);
        return (
          <mesh key={i} position={[r.x, y, r.z]} rotation={[0, 0, 0.12]}>
            <boxGeometry args={[0.006, 0.16, 0.006]} />
            <meshBasicMaterial color="#9fb8ff" transparent opacity={0.55} />
          </mesh>
        );
      })}

      {/* fairy lights along the top of the wall */}
      {lights.map((i) => {
        const x = -1.4 + i * 0.2;
        const y = 2.62 - Math.sin((i / 15) * Math.PI) * 0.18;
        const on = 0.75 + 0.25 * Math.sin(f * 0.2 + i);
        return (
          <mesh key={i} position={[x, y, -0.8]}>
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshBasicMaterial color={[1.0 * on * 2, 0.75 * on * 2, 0.35 * on * 2]} toneMapped={false} />
          </mesh>
        );
      })}

      {/* shelf with books, right wall */}
      <Box p={[0.75, 2.0, -0.78]} s={[0.9, 0.04, 0.2]} c="#6b4a35" />
      {['#7A1F2B', '#2E4A7A', '#3D6B45', '#C9A227', '#7A1F2B', '#E6E0D0'].map((c, i) => (
        <Box key={i} p={[0.4 + i * 0.1, 2.02 + 0.13, -0.78]} s={[0.07, 0.24 + rand(i) * 0.06, 0.16]} c={c} r={[0, 0, i === 5 ? 0.25 : 0]} />
      ))}

      {/* desk */}
      <Box p={[0, 0.76, 0.45]} s={[2.4, 0.06, 0.8]} c="#6B4A35" />
      <Box p={[0, 0.42, 0.8]} s={[2.25, 0.62, 0.04]} c="#5a3e2c" />
      <Box p={[-1.1, 0.37, 0.45]} s={[0.06, 0.74, 0.7]} c="#4f3627" />
      <Box p={[1.1, 0.37, 0.45]} s={[0.06, 0.74, 0.7]} c="#4f3627" />

      {/* laptop: to Biscuit's left, screen angled toward him, glowing */}
      <group position={[0.45, 0, 0.42]} rotation={[0, 0.8, 0]}>
        <Box p={[0, 0.805, 0]} s={[0.5, 0.03, 0.34]} c="#9aa1ab" rough={0.4} />
        <group position={[0, 0.82, 0.17]} rotation={[0.28, 0, 0]}>
          <Box p={[0, 0.17, 0]} s={[0.5, 0.34, 0.02]} c="#8d949e" rough={0.35} />
          <mesh position={[0, 0.17, -0.012]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.45, 0.29]} />
            <meshBasicMaterial color={[0.7, 0.9, 1.4]} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.18, 0.012]}>
            <circleGeometry args={[0.03, 20]} />
            <meshStandardMaterial color="#e8ecf2" emissive="#cfe6ff" emissiveIntensity={0.4} />
          </mesh>
        </group>
      </group>

      {/* books stack + mug + energy cans */}
      <Box p={[-0.78, 0.82, 0.4]} s={[0.4, 0.07, 0.3]} c="#2E4A7A" r={[0, 0.1, 0]} />
      <Box p={[-0.76, 0.89, 0.4]} s={[0.36, 0.07, 0.28]} c="#7A1F2B" r={[0, -0.12, 0]} />
      <Box p={[-0.79, 0.96, 0.41]} s={[0.34, 0.06, 0.26]} c="#3D6B45" r={[0, 0.2, 0]} />
      <mesh position={[-0.45, 0.86, 0.68]} castShadow>
        <cylinderGeometry args={[0.06, 0.055, 0.14, 16]} />
        <meshStandardMaterial color="#E9E4D8" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.72 + i * 0.09, 0.85 + (i === 2 ? -0.03 : 0), 0.7 - i * 0.04]} rotation={i === 2 ? [Math.PI / 2, 0, 0.6] : [0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.12, 14]} />
          <meshStandardMaterial color={i === 1 ? '#2bd46b' : '#1f8fff'} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}

      {/* desk lamp */}
      <group position={[0.98, 0.79, 0.1]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.1, 0.11, 0.03, 20]} />
          <meshStandardMaterial color="#2b2b2b" />
        </mesh>
        <Box p={[0, 0.25, 0]} s={[0.025, 0.5, 0.025]} c="#2b2b2b" r={[0, 0, 0.2]} />
        <mesh position={[-0.07, 0.5, 0.02]} rotation={[0, 0, 0.9]}>
          <coneGeometry args={[0.11, 0.16, 20, 1, true]} />
          <meshStandardMaterial color="#2b2b2b" side={2} />
        </mesh>
        <mesh position={[-0.1, 0.47, 0.02]}>
          <sphereGeometry args={[0.045, 12, 10]} />
          <meshBasicMaterial color={[3, 2.1, 1.1]} toneMapped={false} />
        </mesh>
      </group>

    </>
  );
};
