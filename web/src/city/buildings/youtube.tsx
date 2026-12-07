import { B, Barrel, Block, Cy, Sp, type V3 } from '../kit.tsx'
import { Searchlight, Screen, StringLights, Van } from '../props.tsx'

const RED = '#e5322d'
const DEEP = '#a61f1b'
const CREAM = '#f4efe4'
const DARK = '#24262b'
const BULB = '#ffd98a'

/** The play button: a red rounded tile with a white triangle pointing right, facing the street. */
function PlayButton({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      <B s={[1, 0.7, 0.12]} c={RED} emit={RED} r={0.16} />
      {/* a three-sided cylinder turned to face +z with a corner pointing +x */}
      <Cy r={0.2} h={0.06} seg={3} p={[0.04, 0.32, 0.06]} rot={[Math.PI / 2, Math.PI / 2, 0]} c="#ffffff" emit="#ffffff" shadow={false} />
    </group>
  )
}

/** A row of marquee bulbs. */
function Bulbs({ w, p, n }: { w: number; p: V3; n: number }) {
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => (
        <Sp key={i} r={0.045} p={[-w / 2 + (w * (i + 0.5)) / n, 0, 0]} c={BULB} emit={BULB} shadow={false} />
      ))}
    </group>
  )
}

/** The main hall: a red picture house with a cream marquee over the doors. */
function Hall({ w, h, d, p }: { w: number; h: number; d: number; p: V3 }) {
  const front = d / 2
  return (
    <group position={p}>
      <B s={[w + 0.2, 0.12, d + 0.2]} c="#4b4f57" r={0.03} />
      <B s={[w, h, d]} p={[0, 0.12, 0]} c={RED} r={0.05} rough={0.55} />
      {/* stepped parapet */}
      <B s={[w + 0.08, 0.14, d + 0.08]} p={[0, h + 0.12, 0]} c={DEEP} r={0.03} />
      <B s={[w * 0.5, 0.36, 0.14]} p={[0, h + 0.26, front - 0.07]} c={DEEP} r={0.04} />
      {/* glass doors and poster cases */}
      <B s={[w * 0.42, h * 0.5, 0.05]} p={[0, 0.12, front]} c="#9fd3ec" rough={0.1} metal={0.4} glow="#fff1d6" r={0.01} />
      {[-1, 1].map((side) => (
        <B key={side} s={[0.34, 0.5, 0.05]} p={[side * w * 0.36, 0.3, front]} c={CREAM} glow="#fff6e0" r={0.02} />
      ))}
      {/* marquee canopy with bulbs */}
      <B s={[w * 0.78, 0.26, 0.7]} p={[0, h * 0.62, front + 0.3]} c={CREAM} r={0.05} />
      <B s={[w * 0.7, 0.16, 0.04]} p={[0, h * 0.62 + 0.05, front + 0.66]} c={DARK} r={0.01} shadow={false} />
      <Bulbs w={w * 0.74} n={9} p={[0, h * 0.62 + 0.02, front + 0.67]} />
      <Bulbs w={w * 0.74} n={9} p={[0, h * 0.62 + 0.24, front + 0.67]} />
    </group>
  )
}

/** Cinema: a red picture house with a play-button sign, then more screens and a tower. */
export function YouTubeCinema({ lv }: { lv: number }) {
  const w = lv >= 5 ? 3.0 : 2.6
  const h = lv >= 5 ? 1.7 : 1.5
  const x = lv >= 5 ? -0.5 : -0.2
  const z = 0.45
  const towerH = lv >= 10 ? 6.2 : 4.6
  return (
    <group>
      <Hall w={w} h={h} d={2.3} p={[x, 0, z]} />
      <PlayButton p={[x, h + 0.5, z + 1.1]} s={lv >= 6 ? 1.2 : 0.95} />
      {lv >= 4 && (
        // ticket booth out front
        <group position={[x + w / 2 + 0.55, 0, z + 1.15]}>
          <B s={[0.6, 0.9, 0.55]} c={CREAM} r={0.05} />
          <B s={[0.4, 0.3, 0.04]} p={[0, 0.4, 0.28]} c="#9fd3ec" glow="#fff1d6" r={0.01} />
          <B s={[0.72, 0.1, 0.66]} p={[0, 0.9, 0]} c={RED} r={0.03} />
        </group>
      )}
      {lv >= 5 && (
        // a second screen behind, under a barrel roof
        <group position={[1.55, 0, -1.6]} rotation={[0, Math.PI / 2, 0]}>
          <B s={[1.8, 1.2, 1.5]} c={DEEP} r={0.04} rough={0.6} />
          <Barrel r={0.75} len={1.86} p={[0, 1.2, 0]} c="#3f434b" rough={0.5} metal={0.2} />
        </group>
      )}
      {lv >= 6 && (
        // vertical blade sign on the corner, lined with bulbs
        <group position={[x - w / 2 - 0.12, h * 0.45, z + 0.9]}>
          <B s={[0.16, 1.6, 0.5]} c={RED} emit={lv >= 8 ? RED : undefined} r={0.04} />
          {Array.from({ length: 6 }, (_, i) => (
            <Sp key={i} r={0.04} p={[-0.1, 0.15 + i * 0.26, 0.26]} c={BULB} emit={BULB} shadow={false} />
          ))}
        </group>
      )}
      {lv >= 7 && lv < 9 && (
        <>
          {/* outdoor screen out back */}
          <B s={[0.08, 1.0, 0.08]} p={[-1.6, 0, -1.6]} c="#5b6270" r={0.01} />
          <Screen w={1.5} h={0.85} p={[-1.6, 1.05, -1.55]} />
        </>
      )}
      {lv >= 7 && (
        <>
          <Van p={[2.1, 0, 0.1]} ry={Math.PI / 2} c={CREAM} stripe={RED} />
          <StringLights a={[x - w / 2, h + 0.1, z + 1.2]} b={[x + w / 2, h + 0.1, z + 1.2]} n={7} sag={0.18} />
        </>
      )}
      {lv >= 8 && (
        <>
          <Searchlight p={[x - w / 2 + 0.35, h + 0.26, z - 0.6]} />
          <Searchlight p={[x + w / 2 - 0.35, h + 0.26, z - 0.6]} phase={2} />
        </>
      )}
      {lv >= 9 && (
        // a studio tower behind the hall, with a screen and a giant play button on top
        <group position={[-1.3, 0, -1.6]}>
          <Block s={[1.8, towerH, 1.4]} wall="#2b2d33" style="glass" roof="#1d1f24" />
          <B s={[1.86, 0.1, 1.46]} p={[0, towerH * 0.5, 0]} c={RED} emit={RED} r={0.02} shadow={false} />
          <Screen w={1.4} h={lv >= 10 ? 1.5 : 1.0} p={[0, towerH - (lv >= 10 ? 2.1 : 1.5), 0.75]} />
          <PlayButton p={[0, towerH + 0.15, 0.2]} s={lv >= 10 ? 1.5 : 1.1} />
        </group>
      )}
    </group>
  )
}
