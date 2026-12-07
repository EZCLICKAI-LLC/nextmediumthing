import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { B, Block, Co, Cy, Flag, Gable, Sp, Win, reducedMotion } from '../kit.tsx'
import { LightPool, Planter } from '../props.tsx'

const STONE = '#efe9dc'
const TRIM = '#d4ccb8'
const ROOF = '#127a52'
const GOLD = '#f0c64a'

export function Campfire({ p }: { p: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (ref.current && !reducedMotion) {
      ref.current.scale.y = 1 + Math.sin(clock.elapsedTime * 9) * 0.15
      ref.current.rotation.y = clock.elapsedTime * 2
    }
  })
  return (
    <group position={p}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Sp key={i} r={0.13} low p={[Math.cos(i * 0.9) * 0.42, 0.05, Math.sin(i * 0.9) * 0.42]} c="#8d8a82" />
      ))}
      <B s={[0.6, 0.1, 0.12]} p={[0, 0, 0]} rot={[0, 0.6, 0]} c="#5d3f2c" />
      <B s={[0.6, 0.1, 0.12]} p={[0, 0.05, 0]} rot={[0, -0.6, 0]} c="#5d3f2c" />
      <mesh ref={ref} position={[0, 0.4, 0]}>
        <coneGeometry args={[0.2, 0.6, 5]} />
        <meshStandardMaterial color="#ff9d2e" emissive="#ff6a00" emissiveIntensity={2.5} flatShading toneMapped={false} />
      </mesh>
      <LightPool p={[0, 0, 0]} r={2.2} c="#ff9a3c" strength={0.7} />
      {/* logs to sit on */}
      {[0.6, 2.2, 3.9].map((a) => (
        <Cy key={a} r={0.14} h={0.9} seg={8} p={[Math.cos(a) * 1.3, 0.14, Math.sin(a) * 1.3]} rot={[Math.PI / 2, 0, a]} c="#7a5a3c" />
      ))}
    </group>
  )
}

function Clock({ y, z }: { y: number; z: number }) {
  return (
    <>
      <mesh position={[0, y, z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.05, 28]} />
        <meshStandardMaterial color="#fffdf5" emissive="#ffe2a0" emissiveIntensity={0.4} />
      </mesh>
      <B s={[0.04, 0.26, 0.02]} p={[0, y - 0.02, z + 0.03]} c="#2b2f36" r={0} shadow={false} />
      <B s={[0.18, 0.04, 0.02]} p={[0.07, y, z + 0.03]} c="#2b2f36" r={0} shadow={false} />
    </>
  )
}

/**
 * Town hall: where the brain lives. Starts as the camp's command tent and ends as a
 * domed civic hall with a clock tower, rising with the city through its stages.
 */
export function TownHall({ lv }: { lv: number }) {
  if (lv === 1) {
    return (
      <group>
        <B s={[4.4, 0.1, 3.6]} c="#c79a66" r={0.03} />
        <Gable s={[3.4, 2.3, 3.0]} p={[0, 0.1, 0]} c="#f3ead6" />
        <B s={[0.18, 0.1, 3.06]} p={[0, 2.38, 0]} c={ROOF} r={0.03} />
        <Gable s={[1.3, 1.3, 0.04]} p={[0, 0.1, 1.51]} c="#3a3229" />
        <Flag p={[1.9, 0.1, 1.5]} c={ROOF} h={2.6} />
        <B s={[1.0, 0.55, 0.6]} p={[-1.7, 0.1, 1.3]} c="#c39463" r={0.04} />
      </group>
    )
  }
  if (lv === 2) {
    return (
      <group>
        <B s={[4.0, 0.2, 3.2]} c="#a39d93" r={0.04} />
        <B s={[3.4, 1.6, 2.6]} p={[0, 0.2, 0]} c="#c69a68" r={0.04} />
        {[0.5, 0.95, 1.4].map((y) => (
          <B key={y} s={[3.46, 0.05, 2.66]} p={[0, y, 0]} c="#a47848" r={0.01} shadow={false} />
        ))}
        <Gable s={[3.0, 1.2, 3.8]} p={[0, 1.8, 0]} turn c={ROOF} />
        <B s={[0.7, 1.05, 0.06]} p={[0, 0.2, 1.31]} c="#4a3423" r={0.02} />
        <Win s={[0.55, 0.45, 0.04]} p={[-1.1, 0.8, 1.31]} />
        <Win s={[0.55, 0.45, 0.04]} p={[1.1, 0.8, 1.31]} />
        <Flag p={[2.1, 0, 1.7]} c={ROOF} h={2.8} />
        <Planter p={[-1.2, 0, 1.9]} s={[1.0, 0.45]} />
      </group>
    )
  }

  const w = 3.6 + Math.min(lv - 3, 3) * 0.3
  const floors = lv >= 6 ? 2 : 1
  const h = 1.5 * floors
  const d = 2.9
  const base = lv >= 5 ? 0.5 : 0.32
  const wings = lv >= 7
  const tower = lv >= 8 ? 3.0 + (lv - 8) * 0.8 : 0
  const top = base + h
  const cols = lv >= 6 ? [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25] : [-0.9, -0.3, 0.3, 0.9]
  return (
    <group>
      {/* steps */}
      <B s={[w + 1.3, base * 0.5, d + 1.7]} c={TRIM} r={0.04} />
      <B s={[w + 0.7, base * 0.5, d + 1.0]} p={[0, base * 0.5, 0]} c={TRIM} r={0.04} />
      <Block s={[w, h, d]} p={[0, base, 0]} wall={STONE} style="stone" roof={TRIM} floor={0.75} cap={false} />
      <B s={[w + 0.25, 0.22, d + 0.25]} p={[0, top, 0]} c={TRIM} r={0.04} />
      <B s={[0.85, 1.15, 0.08]} p={[0, base, d / 2]} c="#31453c" r={0.02} />
      {/* portico */}
      {lv >= 4 && (
        <>
          {cols.map((cx) => (
            <Cy key={cx} r={0.12} h={h} seg={12} p={[cx, base, d / 2 + 0.58]} c="#faf7ef" />
          ))}
          <B s={[lv >= 6 ? 3.1 : 2.5, 0.22, 0.95]} p={[0, top, d / 2 + 0.42]} c={TRIM} r={0.03} />
          <Gable s={[lv >= 6 ? 3.1 : 2.5, 0.8, 0.95]} p={[0, top + 0.22, d / 2 + 0.42]} c={STONE} />
        </>
      )}
      {/* roof: pitched at first, then a dome */}
      {lv < 5 && <Gable s={[d + 0.45, 1.05, w + 0.35]} p={[0, top + 0.22, 0]} turn c={ROOF} />}
      {lv >= 5 && (
        <>
          <B s={[w * 0.82, 0.3, d * 0.82]} p={[0, top + 0.22, 0]} c={ROOF} r={0.04} />
          <Cy r={lv >= 9 ? 1.15 : 0.6} h={lv >= 9 ? 0.9 : 0.6} seg={24} p={[0, top + 0.52, 0]} c={STONE} glow="#ffd98a" />
          {lv >= 9 && (
            <>
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2
                return <B key={i} s={[0.1, 0.9, 0.1]} p={[Math.cos(a) * 1.16, top + 0.52, Math.sin(a) * 1.16]} c="#faf7ef" r={0.02} />
              })}
              <Cy r={1.26} h={0.12} seg={24} p={[0, top + 1.42, 0]} c={TRIM} />
            </>
          )}
          <Sp r={lv >= 9 ? 1.15 : 0.62} half p={[0, top + (lv >= 9 ? 1.54 : 1.12), 0]} c={lv === 10 ? GOLD : ROOF} rough={lv === 10 ? 0.25 : 0.55} metal={lv === 10 ? 0.7 : 0} />
          <Cy r={0.14} h={0.45} seg={12} p={[0, top + (lv >= 9 ? 2.64 : 1.72), 0]} c={STONE} />
          <Co r={0.12} h={0.8} seg={12} p={[0, top + (lv >= 9 ? 3.09 : 2.17), 0]} c={GOLD} metal={0.7} rough={0.25} emit={lv === 10 ? '#c79a00' : undefined} />
        </>
      )}
      {/* wings */}
      {wings &&
        [-1, 1].map((side) => (
          <group key={side} position={[side * (w / 2 + 1.1), 0, -0.25]}>
            <B s={[2.35, base * 0.6, 2.6]} c={TRIM} r={0.04} />
            <Block s={[2.1, 1.5, 2.2]} p={[0, base * 0.6, 0]} wall={STONE} style="stone" roof={TRIM} floor={0.75} />
            <Gable s={[2.3, 0.75, 2.4]} p={[0, base * 0.6 + 1.62, 0]} c={ROOF} />
          </group>
        ))}
      {/* clock tower */}
      {tower > 0 && (
        <group position={[0, top + 0.22, -d / 2 + 0.25]}>
          <Block s={[1.1, tower, 1.1]} wall={STONE} style="plain" roof={TRIM} />
          <Co r={0.92} h={1.35} seg={4} p={[0, tower + 0.12, 0]} c={ROOF} />
          <Sp r={0.12} p={[0, tower + 1.55, 0]} c={GOLD} metal={0.7} rough={0.25} />
          <Clock y={tower - 0.6} z={0.56} />
        </group>
      )}
      <Flag p={[-w / 2 - 0.95, 0, d / 2 + 1.25]} c={ROOF} h={2.8} />
      {lv >= 6 && <Flag p={[w / 2 + 0.95, 0, d / 2 + 1.25]} c={ROOF} h={2.8} />}
      {lv >= 5 && (
        <>
          <Planter p={[-1.9, 0, d / 2 + 1.35]} s={[1.0, 0.5]} seed={2} />
          <Planter p={[1.9, 0, d / 2 + 1.35]} s={[1.0, 0.5]} seed={3} />
        </>
      )}
      {lv === 10 && (
        <>
          <Flag p={[-w / 2 - 2.7, 0, 2.2]} c={GOLD} h={2.4} />
          <Flag p={[w / 2 + 2.7, 0, 2.2]} c={GOLD} h={2.4} />
        </>
      )}
    </group>
  )
}
