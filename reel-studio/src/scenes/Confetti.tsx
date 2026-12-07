import {useMemo} from 'react';
import {rand} from '../anim';

/** deterministic confetti burst around a point; k = frames since burst */
export const Confetti: React.FC<{k: number; center?: [number, number, number]; count?: number}> = ({k, center = [0, 0, 0], count = 110}) => {
  const bits = useMemo(
    () =>
      Array.from({length: count}, (_, i) => ({
        x: (rand(i) - 0.5) * 3.4,
        z: (rand(i * 2) - 0.5) * 2.4,
        y0: 2.6 + rand(i * 3) * 1.6,
        v: 0.018 + rand(i * 4) * 0.02,
        spin: rand(i * 5) * 0.3,
        c: ['#FFD83A', '#FF5A5F', '#3FA9F5', '#7BD389', '#ffffff', '#2D4FB8'][Math.floor(rand(i * 6) * 6)],
      })),
    [count],
  );
  if (k < 0) return null;
  return (
    <group position={center}>
      {bits.map((c, i) => {
        const y = c.y0 - k * c.v * 1.6;
        if (y < 0.02) return null;
        return (
          <mesh key={i} position={[c.x + Math.sin(k * 0.1 + i) * 0.15, y, c.z]} rotation={[k * c.spin, k * c.spin * 0.7, i]}>
            <planeGeometry args={[0.05, 0.085]} />
            <meshBasicMaterial color={c.c} side={2} />
          </mesh>
        );
      })}
    </group>
  );
};
