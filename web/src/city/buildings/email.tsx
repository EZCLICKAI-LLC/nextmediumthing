import { B, Block, Co, Cy, Flag, Gable } from '../kit.tsx'
import { AC, Van } from '../props.tsx'

const BRICK = '#b5552d'
const STONE = '#e2dbcb'
const BLUE = '#2d5fa8'
const SLATE = '#5f6b75'

function Mailbox({ p }: { p: [number, number, number] }) {
  return (
    <group position={p}>
      <B s={[0.08, 0.3, 0.08]} c="#2b2f36" r={0.01} />
      <B s={[0.32, 0.42, 0.3]} p={[0, 0.3, 0]} c={BLUE} r={0.08} rough={0.4} />
      <B s={[0.2, 0.03, 0.02]} p={[0, 0.6, 0.15]} c="#ffffff" r={0} shadow={false} />
    </group>
  )
}

/** Post office: brick and stone, growing columns, a second floor, a sorting annex and a clock tower. */
export function EmailPostOffice({ lv }: { lv: number }) {
  const w = lv >= 4 ? 2.8 : 2.5
  const floors = lv >= 6 ? 2 : 1
  const h = 1.25 * floors
  const d = 2.0
  const x = -0.35
  const z = 0.35
  return (
    <group>
      <group position={[x, 0, z]}>
        <B s={[w + 0.3, 0.16, d + 0.3]} c={STONE} r={0.03} />
        <Block s={[w, h, d]} p={[0, 0.16, 0]} wall={BRICK} style="brick" roof={STONE} />
        <B s={[w + 0.06, 0.12, d + 0.06]} p={[0, 0.16 + 1.25, 0]} c={STONE} r={0.02} />
        <B s={[0.6, 0.9, 0.06]} p={[0, 0.16, d / 2]} c="#3a2a1e" r={0.02} />
        <B s={[0.72, 0.1, 0.1]} p={[0, 1.06, d / 2 + 0.02]} c={STONE} r={0.02} />
        {lv >= 4 && (
          <>
            <B s={[1.95, 0.1, 0.75]} p={[0, 0.06, d / 2 + 0.35]} c={STONE} r={0.02} />
            {[-0.78, -0.26, 0.26, 0.78].map((cx) => (
              <Cy key={cx} r={0.08} h={1.05} seg={12} p={[cx, 0.16, d / 2 + 0.42]} c="#f6f2e8" />
            ))}
            <B s={[1.95, 0.16, 0.62]} p={[0, 1.21, d / 2 + 0.33]} c={STONE} r={0.02} />
            {lv >= 7 && <Gable s={[1.95, 0.5, 0.62]} p={[0, 1.37, d / 2 + 0.33]} c={STONE} />}
          </>
        )}
        {lv >= 9 &&
          [-1, 1].map((side) => (
            <group key={side} position={[side * (w / 2 - 0.25), 0, d / 2 - 0.25]}>
              <Block s={[0.62, h + 1.0, 0.62]} p={[0, 0.16, 0]} wall={BRICK} style="brick" roof={STONE} />
              <Co r={0.52} h={0.65} seg={4} p={[0, h + 1.28, 0]} c={SLATE} />
            </group>
          ))}
        {lv >= 10 && (
          <group position={[0, 0.28 + h, -0.2]}>
            <Block s={[1.0, 2.2, 1.0]} wall={BRICK} style="plain" roof={STONE} />
            <Co r={0.82} h={1.0} seg={4} p={[0, 2.32, 0]} c={SLATE} />
            <mesh position={[0, 1.6, 0.51]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.32, 0.32, 0.04, 24]} />
              <meshStandardMaterial color="#fffdf5" emissive="#ffe2a0" emissiveIntensity={0.35} />
            </mesh>
            <B s={[0.03, 0.22, 0.02]} p={[0, 1.6, 0.54]} c="#2b2f36" r={0} shadow={false} />
            <B s={[0.14, 0.03, 0.02]} p={[0.06, 1.6, 0.54]} c="#2b2f36" r={0} shadow={false} />
          </group>
        )}
        {lv >= 6 && lv < 10 && (
          <>
            <AC p={[-w / 2 + 0.45, 0.28 + h, -0.5]} />
            <AC p={[w / 2 - 0.45, 0.28 + h, -0.5]} />
          </>
        )}
      </group>
      <Mailbox p={[-2.15, 0, 1.6]} />
      {lv >= 5 && (
        <group position={[1.75, 0, -0.25]}>
          <B s={[1.25, 0.9, 1.4]} c="#9c4a26" r={0.03} />
          <B s={[1.35, 0.1, 1.5]} p={[0, 0.9, 0]} c={STONE} r={0.02} />
          <B s={[0.85, 0.62, 0.05]} p={[0, 0, 0.7]} c="#626a72" r={0.01} />
          {[0.12, 0.26, 0.4, 0.54].map((y) => (
            <B key={y} s={[0.85, 0.015, 0.06]} p={[0, y, 0.71]} c="#4d545b" r={0} shadow={false} />
          ))}
          <Van p={[0, 0, 1.45]} ry={Math.PI / 2} />
        </group>
      )}
      {lv >= 7 && <Flag p={[-2.25, 0, 0.9]} c={BLUE} h={2.4} />}
      {lv >= 8 && (
        <group position={[x, 0, -1.6]}>
          <Block s={[w, 1.0, 1.2]} wall="#9c4a26" style="plain" cap={false} />
          {[-1, 0, 1].map((i) => (
            <Gable key={i} s={[w / 3, 0.42, 1.2]} p={[(i * w) / 3, 1.0, 0]} turn={false} c={SLATE} />
          ))}
        </group>
      )}
      {lv >= 10 && <Van p={[1.75, 0, -1.65]} ry={-Math.PI / 2} c="#f4f2ea" />}
    </group>
  )
}
