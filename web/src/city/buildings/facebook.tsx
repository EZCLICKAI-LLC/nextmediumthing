import { B, Block, Co, Cy, Flag, Gable, Sp } from '../kit.tsx'
import { Bench, Planter, Tree } from '../props.tsx'

const WALL = '#f4efe4'
const BLUE = '#2f6fdb'
const TRIM = '#d6cfbd'
const GOLD = '#f0c64a'

/** Community hall: a blue-roofed meeting hall that gains a porch, wings, a clock tower and a dome. */
export function FacebookHall({ lv }: { lv: number }) {
  const W = 2.5
  const D = 2.0
  const floors = lv >= 7 ? 2 : 1
  const h = 1.3 * floors
  const z = 0.3
  const towerH = lv >= 9 ? 4.4 : 3.5
  return (
    <group>
      {/* plinth and steps */}
      <B s={[W + 0.4, 0.16, D + 0.4]} p={[0, 0, z]} c={TRIM} r={0.03} />
      {lv >= 10 && (
        <>
          <B s={[2.4, 0.1, 0.7]} p={[0, 0, z + D / 2 + 0.55]} c={TRIM} r={0.02} />
          <B s={[2.0, 0.06, 0.4]} p={[0, 0.1, z + D / 2 + 0.45]} c={TRIM} r={0.02} />
        </>
      )}
      <Block s={[W, h, D]} p={[0, 0.16, z]} wall={WALL} style="grid" roof={TRIM} cap={false} />
      <B s={[0.56, 0.86, 0.06]} p={[0, 0.16, z + D / 2]} c="#33507f" r={0.02} />
      <B s={[0.7, 0.08, 0.1]} p={[0, 1.02, z + D / 2 + 0.02]} c={TRIM} r={0.02} />
      {lv >= 9 ? (
        <>
          <B s={[W + 0.16, 0.16, D + 0.16]} p={[0, 0.16 + h, z]} c={TRIM} r={0.04} />
          <Cy r={0.82} h={0.4} seg={20} p={[0, 0.32 + h, z]} c={WALL} />
          <Sp r={0.82} half p={[0, 0.72 + h, z]} c={lv >= 10 ? GOLD : BLUE} rough={lv >= 10 ? 0.3 : 0.6} metal={lv >= 10 ? 0.6 : 0} />
          <Cy r={0.04} h={0.4} seg={8} p={[0, 1.5 + h, z]} c="#e4e4de" />
          <Sp r={0.08} p={[0, 1.95 + h, z]} c={GOLD} metal={0.6} rough={0.3} />
        </>
      ) : (
        <>
          <Gable s={[D + 0.45, 0.95, W + 0.35]} p={[0, 0.16 + h, z]} turn c={BLUE} />
          <B s={[W + 0.4, 0.05, 0.08]} p={[0, 0.14 + h, z + D / 2 + 0.2]} c="#ffffff" r={0.01} />
        </>
      )}
      {/* porch */}
      {lv >= 4 && (
        <>
          {[-0.7, -0.24, 0.24, 0.7].map((x) => (
            <Cy key={x} r={0.07} h={1.0} seg={10} p={[x, 0.16, z + D / 2 + 0.35]} c="#ffffff" />
          ))}
          <B s={[1.8, 0.1, 0.65]} p={[0, 1.16, z + D / 2 + 0.25]} c="#ffffff" r={0.02} />
          <Gable s={[1.8, 0.4, 0.7]} p={[0, 1.26, z + D / 2 + 0.25]} c={BLUE} />
          <Bench p={[1.65, 0, z + D / 2 + 0.4]} ry={0} />
        </>
      )}
      {/* wings */}
      {lv >= 5 &&
        [-1, 1].map((side) => (
          <group key={side} position={[side * 1.82, 0, 0.1]}>
            <B s={[1.3, 0.14, 1.7]} c={TRIM} r={0.03} />
            <Block s={[1.15, lv >= 8 ? 1.9 : 1.05, 1.6]} p={[0, 0.14, 0]} wall={WALL} style="grid" cap={false} />
            <Gable s={[1.35, 0.55, 1.8]} p={[0, 0.14 + (lv >= 8 ? 1.9 : 1.05), 0]} c={BLUE} />
          </group>
        ))}
      {/* clock tower */}
      {lv >= 6 && (
        <group position={[0, 0, -1.25]}>
          <Block s={[0.95, towerH, 0.95]} wall={WALL} style="plain" roof={TRIM} />
          <B s={[1.05, 0.14, 1.05]} p={[0, towerH * 0.62, 0]} c={TRIM} r={0.03} />
          <Co r={0.75} h={0.95} seg={4} p={[0, towerH + 0.12, 0]} c={BLUE} />
          <Sp r={0.08} p={[0, towerH + 1.12, 0]} c={GOLD} metal={0.6} rough={0.3} />
          {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => (
            <group key={a} rotation={[0, a, 0]}>
              <mesh position={[0, towerH - 0.45, 0.48]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.26, 0.26, 0.04, 24]} />
                <meshStandardMaterial color="#fffdf5" emissive="#ffe2a0" emissiveIntensity={0.35} />
              </mesh>
              <B s={[0.03, 0.18, 0.02]} p={[0, towerH - 0.45, 0.51]} c="#2b2f36" r={0} shadow={false} />
              <B s={[0.12, 0.03, 0.02]} p={[0.05, towerH - 0.45, 0.51]} c="#2b2f36" r={0} shadow={false} />
            </group>
          ))}
        </group>
      )}
      {lv >= 7 && <Flag p={[-2.25, 0, 1.5]} c={BLUE} h={2.4} />}
      {lv >= 8 && (
        <>
          <Tree p={[-1.95, 0, -1.85]} kind="round" s={0.75} />
          <Tree p={[1.95, 0, -1.85]} kind="round" s={0.75} />
          <Planter p={[-1.4, 0, 1.75]} s={[0.8, 0.45]} seed={4} />
        </>
      )}
      {lv >= 10 && <Flag p={[2.3, 0, 1.15]} c={GOLD} h={2.2} />}
    </group>
  )
}
