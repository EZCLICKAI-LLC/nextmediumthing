import { B, Barrel, Block, Co, Cy, Sp, Torus, type V3 } from '../kit.tsx'
import { Crate, Searchlight, Screen, StringLights, Van } from '../props.tsx'

const CHAR = '#262a33'
const ROOF = '#3a404d'
const CYAN = '#25f4ee'
const PINK = '#fe2c55'
const WHITE = '#f4f5f7'

/** A soundstage: a dark hall under a barrel roof, with neon trim along the front. */
function Stage({ w, h, d, p, ry = 0, neon = true }: { w: number; h: number; d: number; p: V3; ry?: number; neon?: boolean }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B s={[w, 0.12, d + 0.1]} c="#4b5260" r={0.03} />
      <B s={[w, h, d]} p={[0, 0.08, 0]} c={CHAR} r={0.05} rough={0.6} />
      <Barrel r={d / 2} len={w + 0.06} p={[0, h + 0.08, 0]} c={ROOF} rough={0.5} metal={0.2} />
      {[-0.33, 0, 0.33].map((f) => (
        <B key={f} s={[0.06, 0.06, d + 0.04]} p={[f * w, h + 0.05, 0]} c="#555d6c" r={0.01} shadow={false} />
      ))}
      {/* roll-up door and side door */}
      <B s={[w * 0.4, h * 0.72, 0.05]} p={[-w * 0.2, 0.08, d / 2]} c="#1a1c21" r={0.02} />
      {Array.from({ length: 5 }, (_, i) => (
        <B key={i} s={[w * 0.4, 0.02, 0.06]} p={[-w * 0.2, 0.2 + i * h * 0.13, d / 2]} c="#2c3038" r={0} shadow={false} />
      ))}
      <B s={[0.34, 0.66, 0.05]} p={[w * 0.24, 0.08, d / 2]} c="#495061" r={0.02} />
      {neon && (
        <>
          <B s={[w * 0.9, 0.06, 0.05]} p={[0, 0.08 + h * 0.86, d / 2 + 0.02]} c={CYAN} emit={CYAN} r={0.02} shadow={false} />
          <B s={[w * 0.9, 0.06, 0.05]} p={[0, 0.08 + h * 0.86 - 0.12, d / 2 + 0.02]} c={PINK} emit={PINK} r={0.02} shadow={false} />
        </>
      )}
    </group>
  )
}

function WaterTower({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Cy key={`${x}${z}`} r={0.035} h={2.2} seg={6} p={[x * 0.3, 0, z * 0.3]} c="#8a909a" metal={0.4} />))}
      <B s={[0.7, 0.04, 0.04]} p={[0, 1.2, 0.3]} c="#8a909a" r={0} />
      <B s={[0.04, 0.04, 0.7]} p={[0.3, 1.2, 0]} c="#8a909a" r={0} />
      <Cy r={0.52} h={0.8} p={[0, 2.15, 0]} c={WHITE} rough={0.5} />
      <Torus r={0.53} tube={0.03} p={[0, 2.62, 0]} c={CYAN} emit={CYAN} shadow={false} />
      <Co r={0.58} h={0.36} seg={16} p={[0, 2.95, 0]} c={PINK} flat={false} />
    </group>
  )
}

function Crane({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <B s={[0.6, 0.18, 0.6]} c="#3a3f49" r={0.04} />
      <Cy r={0.06} h={1.1} p={[0, 0.18, 0]} c="#5b6270" />
      <B s={[1.4, 0.07, 0.07]} p={[0.25, 1.28, 0]} rot={[0, 0, 0.25]} c="#5b6270" r={0.02} />
      <B s={[0.3, 0.22, 0.2]} p={[0.88, 1.38, 0]} c="#1b1d22" r={0.03} />
      <Cy r={0.06} h={0.12} p={[1.04, 1.43, 0]} rot={[0, 0, Math.PI / 2]} c="#2b3d50" />
    </group>
  )
}

/** Film studio: soundstages, a lot water tower, then a glass tower with a video wall. */
export function TikTokStudio({ lv }: { lv: number }) {
  const w = lv >= 5 ? 2.8 : lv === 4 ? 2.7 : 2.5
  const h = lv >= 5 ? 1.55 : 1.4
  const x = lv >= 5 ? -1.0 : -0.3
  const towerH = lv >= 10 ? 6.4 : 4.8
  return (
    <group>
      <Stage w={w} h={h} d={2.2} p={[x, 0, 0.7]} />
      {/* ring light on the roof */}
      <group position={[x + w * 0.28, h + 1.0, 0.7]}>
        <Cy r={0.03} h={0.45} seg={6} c="#8a909a" />
        <Torus r={0.32} tube={0.045} p={[0, 0.75, 0]} rot={[0, 0, 0]} c={WHITE} emit="#ffffff" />
      </group>
      {lv >= 4 && <B s={[0.36, 0.14, 0.04]} p={[x + w * 0.24, 0.86, 1.82]} c="#ff3b3b" emit="#ff3b3b" r={0.02} shadow={false} />}
      {lv >= 4 && lv < 7 && <Crane p={[1.5, 0, 1.0]} />}
      {lv < 5 && (
        <>
          <Crate p={[1.6, 0, -1.4]} c="#3a3f49" />
          <Crate p={[1.15, 0, -1.6]} c={CYAN} s={0.34} />
        </>
      )}
      {lv >= 5 && <Stage w={1.8} h={1.2} d={1.6} p={[1.55, 0, -1.3]} ry={Math.PI / 2} neon={lv >= 7} />}
      {lv >= 6 && lv < 9 && <WaterTower p={[-1.6, 0, -1.6]} />}
      {lv >= 7 && (
        <>
          <Van p={[1.55, 0, 1.1]} ry={Math.PI / 2} c={CYAN} stripe={PINK} />
          <StringLights a={[0.5, 1.55, 1.85]} b={[2.3, 1.2, 1.85]} n={6} sag={0.2} />
          {/* billboard on the second stage */}
          <B s={[0.06, 0.6, 0.06]} p={[1.55, 2.1, -1.3]} c="#5b6270" r={0.01} />
          <Screen w={1.3} h={0.6} p={[1.55, 2.5, -1.25]} />
        </>
      )}
      {lv >= 8 && (
        <>
          <Searchlight p={[x - 0.9, h + 1.12, 0.7]} />
          <Searchlight p={[x + 0.9, h + 1.12, 0.7]} phase={2} />
        </>
      )}
      {lv >= 9 && (
        <group position={[-1.25, 0, -1.55]}>
          <Block s={[1.9, towerH, 1.5]} wall="#2a2e38" style="glass" roof="#1d2027" />
          <B s={[1.96, 0.1, 1.56]} p={[0, towerH * 0.5, 0]} c={CYAN} emit={CYAN} r={0.02} shadow={false} />
          <Screen w={1.5} h={lv >= 10 ? 1.6 : 1.1} p={[0, towerH - (lv >= 10 ? 2.2 : 1.6), 0.8]} />
          <WaterTower p={[0.45, towerH + 0.12, -0.2]} s={0.55} />
          {lv >= 10 && (
            <>
              <Cy r={0.05} h={1.4} seg={8} p={[-0.5, towerH + 0.12, 0.2]} c="#d8d8d2" metal={0.6} />
              <Sp r={0.13} p={[-0.5, towerH + 1.6, 0.2]} c="#ff4d6d" emit="#ff2a55" shadow={false} />
              {/* a big play button on the roof */}
              <group position={[-0.35, towerH + 0.2, 0.35]} rotation={[0, 0, 0]}>
                <B s={[0.9, 0.9, 0.12]} p={[0, 0, 0]} c={PINK} emit={PINK} r={0.15} />
                <B s={[0.9, 0.9, 0.12]} p={[0.06, 0.04, -0.08]} c={CYAN} emit={CYAN} r={0.15} />
              </group>
            </>
          )}
        </group>
      )}
    </group>
  )
}
