import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { B, Block, Co, Cy, Sp, reducedMotion, useLook } from '../kit.tsx'
import { AC, Solar } from '../props.tsx'

const DARK = '#22262c'
const STEEL = '#c9ced4'
const RED = '#e2463b'

/** Rings that pulse outward from the top of the mast: the tower is on air. */
function Signal({ y }: { y: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const { condition } = useLook()
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return
      const t = reducedMotion ? (i + 1) / 3 : (clock.elapsedTime * 0.45 + i / 3) % 1
      m.scale.setScalar(0.4 + t * 2.6)
      ;(m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t)
    })
  })
  if (condition === 'neglected') return null
  return (
    <group position={[0, y, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => void (refs.current[i] = m)} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.025, 6, 32]} />
          <meshBasicMaterial color="#cfefff" transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Dish({ p, ry = 0, s = 1 }: { p: [number, number, number]; ry?: number; s?: number }) {
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Cy r={0.05} h={0.3} seg={8} c="#8a9096" />
      <group position={[0, 0.34, 0]} rotation={[0.8, 0, 0]}>
        <Co r={0.38} h={0.16} seg={20} rot={[Math.PI, 0, 0]} c={STEEL} flat={false} rough={0.35} metal={0.4} />
        <Cy r={0.02} h={0.32} seg={6} p={[0, -0.02, 0]} c="#8a9096" />
      </group>
    </group>
  )
}

/** Broadcast tower: a black-glass station under a red and white mast that climbs every level. */
export function XTower({ lv }: { lv: number }) {
  const mast = 2.4 + (lv - 3) * 1.05 // 2.4 at level 3 up to about 9.8
  const baseW = lv >= 7 ? 2.7 : 2.1
  const baseH = lv >= 8 ? 1.5 : 1.0
  const bands = Math.max(4, Math.round(mast / 0.8))
  const z = 0.45
  return (
    <group>
      <B s={[baseW + 0.3, 0.12, 2.2]} p={[0, 0, z]} c="#3a4048" r={0.03} />
      <Block s={[baseW, baseH, 1.9]} p={[0, 0.12, z]} wall={DARK} style="band" roof="#30353c" floor={0.75} />
      <B s={[0.7, 0.75, 0.05]} p={[0, 0.12, z + 0.96]} c="#9fd3ec" rough={0.1} metal={0.4} glow="#e8f6ff" r={0.01} />
      <B s={[1.1, 0.06, 0.55]} p={[0, 0.9, z + 1.15]} c="#ececea" r={0.02} />
      {/* banded mast */}
      <group position={[0, baseH + 0.24, z - 0.1]}>
        <B s={[0.7, 0.2, 0.7]} c="#4a5159" r={0.04} />
        {Array.from({ length: bands }, (_, i) => {
          const seg = mast / bands
          const r0 = 0.24 - (0.17 * i) / bands
          const r1 = 0.24 - (0.17 * (i + 1)) / bands
          return <Cy key={i} r={[r1, r0]} h={seg} seg={8} p={[0, 0.2 + seg * i, 0]} c={i % 2 ? '#f6f5f2' : RED} rough={0.5} />
        })}
        {lv >= 6 && <Cy r={0.55} h={0.08} p={[0, mast * 0.45, 0]} c={STEEL} metal={0.5} rough={0.3} />}
        {lv >= 8 && <Cy r={0.42} h={0.08} p={[0, mast * 0.68, 0]} c={STEEL} metal={0.5} rough={0.3} />}
        {lv >= 9 && (
          <group position={[0, mast * 0.8, 0]}>
            <Cy r={[0.8, 0.5]} h={0.5} seg={20} c={DARK} />
            <Cy r={0.8} h={0.3} seg={20} p={[0, 0.5, 0]} c="#8fd3f0" rough={0.1} metal={0.4} glow="#d6f1ff" />
            <Cy r={0.86} h={0.08} seg={20} p={[0, 0.8, 0]} c={STEEL} metal={0.5} rough={0.3} />
          </group>
        )}
        <Cy r={0.025} h={0.8} seg={6} p={[0, mast + 0.2, 0]} c={STEEL} />
        <Sp r={0.09} p={[0, mast + 1.05, 0]} c="#ff4d3d" emit="#ff2a1a" shadow={false} />
        {lv >= 10 && <Signal y={mast + 0.95} />}
      </group>
      {lv >= 5 && <Dish p={[-baseW / 2 + 0.4, baseH + 0.24, z + 0.55]} ry={0.6} />}
      {lv >= 6 && <Dish p={[-1.65, 0, -1.6]} ry={0.9} s={1.8} />}
      {lv >= 7 && (
        <>
          <Dish p={[baseW / 2 - 0.4, baseH + 0.24, z + 0.55]} ry={-0.6} />
          <Block s={[1.3, 0.9, 1.1]} p={[1.5, 0, -1.55]} wall="#2d3239" style="band" floor={0.9} />
          <Solar p={[1.5, 1.02, -1.55]} w={1.0} d={0.7} />
        </>
      )}
      {lv >= 8 && (
        <>
          <AC p={[-baseW / 2 + 0.45, baseH + 0.24, z - 0.55]} />
          <AC p={[baseW / 2 - 0.45, baseH + 0.24, z - 0.55]} />
        </>
      )}
    </group>
  )
}
