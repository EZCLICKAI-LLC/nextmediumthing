import {rand} from '../anim';
import {Box, Cloud, Grass, Tree} from '../scenes/props';

const avoidPath = (x: number, z: number) => Math.abs(x) < 1.35 && z > -8.5;

/** golden-hour campus quad with the hall + clock tower at z=-12; path runs along z; character at origin */
export const CampusSet: React.FC = () => (
  <>
      <color attach="background" args={['#8EC3EE']} />
      <fog attach="fog" args={['#F4D3A8', 18, 75]} />

      <hemisphereLight args={['#bfe0ff', '#6f8a3e', 0.9]} />
      <directionalLight
        position={[7, 6, 5]}
        intensity={2.6}
        color="#FFD9A0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />

      {/* ground + path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#86B94F" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -2]} receiveShadow>
        <planeGeometry args={[2.2, 14]} />
        <meshStandardMaterial color="#E3CFA0" roughness={1} />
      </mesh>
      {Array.from({length: 40}, (_, i) => (
        <mesh key={i} position={[(rand(i * 9) - 0.5) * 2, 0.01, 4 - rand(i * 8) * 12]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.03 + rand(i) * 0.03, 6]} />
          <meshStandardMaterial color="#b8a57a" />
        </mesh>
      ))}
      <Grass count={500} area={[-9, 9, -10, 5]} avoid={avoidPath} />

      {/* the hall */}
      <group position={[0, 0, -12]}>
        <Box p={[0, 2.2, 0]} s={[11, 4.4, 2]} c="#B4553D" />
        <Box p={[0, 4.5, 0.05]} s={[11.3, 0.22, 2.2]} c="#EDE6D6" />
        <Box p={[0, 0.15, 1.1]} s={[4, 0.3, 0.8]} c="#D8D0BE" />
        <Box p={[0, 0.38, 0.9]} s={[3.4, 0.16, 0.5]} c="#D8D0BE" />
        {[-1.5, -0.5, 0.5, 1.5].map((x) => (
          <mesh key={x} position={[x, 2.1, 1.25]} castShadow>
            <cylinderGeometry args={[0.17, 0.2, 3.6, 14]} />
            <meshStandardMaterial color="#F1EBDD" />
          </mesh>
        ))}
        <mesh position={[0, 4.35, 1.3]} rotation={[0, 0, 0]} scale={[2.4, 0.7, 0.35]} castShadow>
          <cylinderGeometry args={[1, 1, 1, 3]} />
          <meshStandardMaterial color="#F1EBDD" />
        </mesh>
        <Box p={[0, 3.95, 1.3]} s={[4.2, 0.18, 0.4]} c="#F1EBDD" />
        {/* windows */}
        {[-4.4, -3.3, -2.4, 2.4, 3.3, 4.4].flatMap((x) =>
          [1.3, 3.0].map((y) => (
            <group key={`${x}-${y}`} position={[x, y, 1.01]}>
              <Box p={[0, 0, 0]} s={[0.7, 1.0, 0.04]} c="#EDE6D6" shadow={false} />
              <Box p={[0, 0, 0.02]} s={[0.56, 0.86, 0.04]} c="#304766" e="#ffcf8a" ei={rand(x * y) > 0.6 ? 0.35 : 0} shadow={false} rough={0.3} />
            </group>
          )),
        )}
        {/* clock tower */}
        <Box p={[0, 5.6, 0]} s={[1.6, 2.2, 1.6]} c="#B4553D" />
        <mesh position={[0, 5.8, 0.81]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.05, 32]} />
          <meshStandardMaterial color="#FFF8E8" />
        </mesh>
        <Box p={[0, 5.92, 0.85]} s={[0.04, 0.3, 0.02]} c="#222" r={[0, 0, 0.2]} />
        <Box p={[0.1, 5.8, 0.85]} s={[0.24, 0.04, 0.02]} c="#222" />
        <mesh position={[0, 7.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[1.3, 1.3, 4]} />
          <meshStandardMaterial color="#2F5D50" flatShading />
        </mesh>
      </group>

      {/* trees */}
      <Tree p={[-2.8, 0, -2.5]} seed={1} />
      <Tree p={[3.0, 0, -3.2]} seed={2} size={1.1} />
      <Tree p={[-4.8, 0, -6]} seed={3} size={1.2} />
      <Tree p={[5.2, 0, -7]} seed={4} size={1.3} />
      <Tree p={[-2.6, 0, -8.5]} seed={5} />
      <Tree p={[2.5, 0, -9]} seed={6} />
      <Tree p={[-7, 0, -3]} seed={7} size={1.3} />
      <Tree p={[7.5, 0, -2]} seed={8} size={1.2} />

      {/* lamp posts */}
      {[[-1.6, 0.5], [1.6, -2.5]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 2.4, 10]} />
            <meshStandardMaterial color="#26302b" />
          </mesh>
          <mesh position={[0, 2.45, 0]}>
            <sphereGeometry args={[0.13, 14, 10]} />
            <meshStandardMaterial color="#fff2cc" emissive="#ffd890" emissiveIntensity={0.8} />
          </mesh>
        </group>
      ))}

      <Cloud p={[-6, 9, -26]} s={1.6} />
      <Cloud p={[5, 10.5, -30]} s={2} />
      <Cloud p={[12, 8, -24]} s={1.3} />
      <Cloud p={[-14, 11, -32]} s={2.2} />

  </>
);
