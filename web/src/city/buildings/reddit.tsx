import { B, Co, Cy, Gable, Sp, Win, type V3 } from '../kit.tsx'
import { Keg, Smoke, StringLights, Umbrella } from '../props.tsx'

const WALL = '#f2e3c4'
const BEAM = '#5d3f2c'
const ROOF = '#ff5a1f'
const STONE = '#a39d93'

/** A timber-framed block: plaster walls with dark posts, a rail and windows on the front. */
function Timber({ s, p = [0, 0, 0], wins = 2 }: { s: V3; p?: V3; wins?: number }) {
  const [w, h, d] = s
  return (
    <group position={p}>
      <B s={s} c={WALL} r={0.03} />
      {[-1, 1].map((x) => (
        <B key={x} s={[0.1, h, 0.1]} p={[x * (w / 2 - 0.02), 0, d / 2]} c={BEAM} r={0.01} />
      ))}
      {[-1, 1].map((x) => (
        <B key={x} s={[0.1, h, 0.1]} p={[x * (w / 2 - 0.02), 0, -d / 2]} c={BEAM} r={0.01} />
      ))}
      <B s={[w + 0.06, 0.09, 0.09]} p={[0, h - 0.09, d / 2]} c={BEAM} r={0.01} />
      <B s={[w + 0.06, 0.09, 0.09]} p={[0, 0, d / 2]} c={BEAM} r={0.01} />
      {Array.from({ length: wins }, (_, i) => {
        const x = -w / 2 + (w / (wins + 1)) * (i + 1)
        return (
          <group key={i}>
            <Win s={[0.42, 0.38, 0.04]} p={[x, h * 0.38, d / 2 + 0.01]} />
            <B s={[0.5, 0.05, 0.06]} p={[x, h * 0.38 - 0.05, d / 2 + 0.03]} c={BEAM} r={0.01} shadow={false} />
            <B s={[0.03, 0.38, 0.05]} p={[x, h * 0.38, d / 2 + 0.03]} c={BEAM} r={0} shadow={false} />
          </group>
        )
      })}
    </group>
  )
}

/** Tavern: the town's talking shop. A cottage that gains a jettied upper floor, a wing, a beer garden and turrets. */
export function RedditTavern({ lv }: { lv: number }) {
  const w = lv >= 4 ? 2.6 : 2.3
  const d = 2.0
  const x = -0.5
  const z = 0.3
  const upper = lv >= 5
  const top = upper ? 2.38 : 1.29
  return (
    <group>
      <group position={[x, 0, z]}>
        <B s={[w + 0.24, 0.14, d + 0.24]} c={STONE} r={0.03} />
        <Timber s={[w, 1.15, d]} p={[0, 0.14, 0]} />
        <B s={[0.5, 0.82, 0.06]} p={[w * 0.2, 0.14, d / 2 + 0.02]} c={BEAM} r={0.02} />
        <Sp r={0.035} p={[w * 0.2 + 0.15, 0.55, d / 2 + 0.07]} c="#e3b341" metal={0.6} />
        {upper && <Timber s={[w + 0.3, 1.05, d + 0.3]} p={[0, 1.29, 0]} wins={3} />}
        <Gable s={[d + (upper ? 0.75 : 0.45), 1.05, w + (upper ? 0.65 : 0.35)]} p={[0, top + 0.04, 0]} turn c={ROOF} rough={0.6} />
        {/* dormers */}
        {lv >= 8 &&
          [-0.55, 0.55].map((dx) => (
            <group key={dx} position={[dx, top + 0.1, d / 2 - 0.05]}>
              <B s={[0.5, 0.45, 0.5]} c={WALL} r={0.02} />
              <Win s={[0.3, 0.26, 0.04]} p={[0, 0.08, 0.25]} />
              <Gable s={[0.62, 0.32, 0.6]} p={[0, 0.45, 0]} c={ROOF} />
            </group>
          ))}
        {/* chimney with smoke */}
        <B s={[0.38, top + 1.1, 0.38]} p={[-w / 2 + 0.5, 0, -d / 2 + 0.35]} c={STONE} r={0.03} />
        <B s={[0.46, 0.1, 0.46]} p={[-w / 2 + 0.5, top + 1.1, -d / 2 + 0.35]} c="#8c867c" r={0.02} />
        <Smoke p={[-w / 2 + 0.5, top + 1.25, -d / 2 + 0.35]} />
        {/* hanging sign */}
        <B s={[0.06, 0.06, 0.55]} p={[w / 2 + 0.02, 1.05, d / 2 - 0.05]} c={BEAM} r={0.01} />
        <B s={[0.05, 0.42, 0.42]} p={[w / 2 + 0.02, 0.6, d / 2 + 0.05]} c={ROOF} r={0.02} />
        <B s={[0.06, 0.24, 0.24]} p={[w / 2 + 0.02, 0.69, d / 2 + 0.05]} c="#ffffff" r={0.1} />
        {/* turrets */}
        {lv >= 9 &&
          (lv >= 10 ? [d / 2 + 0.05, -d / 2 - 0.05] : [d / 2 + 0.05]).map((tz) => (
            <group key={tz} position={[-w / 2 - 0.1, 0, tz]}>
              <Cy r={0.48} h={3.3} seg={12} c={WALL} />
              <Cy r={0.52} h={0.1} seg={12} p={[0, 2.2, 0]} c={BEAM} />
              <Co r={0.66} h={1.15} seg={12} p={[0, 3.3, 0]} c={ROOF} flat={false} rough={0.6} />
              <Win s={[0.28, 0.38, 0.04]} p={[0, 2.5, 0.47]} />
              <Sp r={0.06} p={[0, 4.5, 0]} c="#e3b341" metal={0.6} rough={0.3} />
            </group>
          ))}
        {lv >= 10 && (
          <>
            <Cy r={0.04} h={0.5} seg={6} p={[0, top + 1.07, 0]} c={BEAM} />
            <Sp r={0.24} p={[0, top + 1.75, 0]} c="#fff1d6" emit="#ffb347" />
          </>
        )}
      </group>
      {/* wing */}
      {lv >= 6 && (
        <group position={[1.65, 0, -0.9]}>
          <B s={[1.5, 0.14, 1.7]} c={STONE} r={0.03} />
          <Timber s={[1.35, 1.1, 1.55]} p={[0, 0.14, 0]} wins={1} />
          <Gable s={[1.55, 0.75, 1.75]} p={[0, 1.24, 0]} c={ROOF} rough={0.6} />
        </group>
      )}
      {/* beer garden */}
      {lv >= 7 && (
        <group position={[1.65, 0, 1.05]}>
          <B s={[1.5, 0.05, 1.5]} c="#c9a36d" r={0.02} />
          <Umbrella p={[-0.3, 0.05, -0.25]} c={ROOF} />
          <Umbrella p={[0.4, 0.05, 0.4]} c="#ffd166" />
          {[-0.72, 0.72].map((gx) => (
            <Cy key={gx} r={0.035} h={1.55} seg={6} p={[gx, 0, 0.72]} c={BEAM} />
          ))}
          <StringLights a={[-0.72, 1.5, 0.72]} b={[0.72, 1.5, 0.72]} n={7} sag={0.2} />
          <StringLights a={[0.72, 1.5, 0.72]} b={[0.72, 1.55, -0.7]} n={6} sag={0.18} />
        </group>
      )}
      {lv >= 8 && (
        <group position={[-2.05, 0, -1.65]}>
          <Keg p={[0, 0, 0]} />
          <Keg p={[0.42, 0, 0]} />
          <Keg p={[0.21, 0.44, 0]} />
        </group>
      )}
    </group>
  )
}
