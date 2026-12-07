import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { PLATFORMS } from '../../../shared/platforms.ts'
import type { BuildingState } from '../../../shared/city.ts'
import { B, Co, Cy, Flag, LookContext, Pop, reducedMotion, useLook } from './kit.tsx'
import { Bush, Crate, Planter } from './props.tsx'
import { LOT, type LotSpot } from './layout.ts'
import { PlatformBuilding } from './buildings/index.tsx'
import { SignBoard } from './SignBoard.tsx'

const H = LOT / 2

/** A fenced building site with a sign: the platform is not connected yet. */
function EmptyLot() {
  return (
    <group>
      <B s={[4.6, 0.04, 4.0]} p={[0, 0, -0.2]} c="#c8a878" r={0} />
      {/* site fence */}
      {[-2.3, 2.3].map((x) => (
        <B key={x} s={[0.04, 0.55, 4.0]} p={[x, 0, -0.2]} c="#e9e4d6" opacity={0.85} r={0} shadow={false} />
      ))}
      <B s={[4.6, 0.55, 0.04]} p={[0, 0, -2.2]} c="#e9e4d6" opacity={0.85} r={0} shadow={false} />
      {/* hoarding with yellow and black stripes */}
      <Cy r={0.05} h={1.4} seg={6} p={[-0.7, 0, 1.25]} c="#7a5a3c" />
      <Cy r={0.05} h={1.4} seg={6} p={[0.7, 0, 1.25]} c="#7a5a3c" />
      <B s={[1.7, 0.72, 0.06]} p={[0, 0.62, 1.25]} c="#f3c623" r={0.02} />
      {[-0.55, 0, 0.55].map((x) => (
        <B key={x} s={[0.16, 0.66, 0.07]} p={[x, 0.65, 1.25]} rot={[0, 0, 0.5]} c="#23282b" r={0} />
      ))}
      <Co r={0.17} h={0.42} p={[-1.7, 0, 1.6]} c="#ff7a1a" />
      <Co r={0.17} h={0.42} p={[1.6, 0, 1.7]} c="#ff7a1a" />
      <Crate p={[1.3, 0, -1.2]} s={0.6} />
      <Crate p={[1.35, 0.5, -1.15]} s={0.42} c="#d6ad7a" />
      <B s={[1.4, 0.18, 0.5]} p={[-1.1, 0, -1.3]} c="#a7a39a" r={0.03} />
      <B s={[1.2, 0.16, 0.45]} p={[-1.05, 0.18, -1.3]} c="#bab6ac" r={0.03} />
    </group>
  )
}

function Scaffold() {
  return (
    <group position={[2.15, 0, 0.3]}>
      {[-0.7, 0.7].flatMap((z) => [-0.25, 0.25].map((x) => <Cy key={`${x}${z}`} r={0.03} h={2.4} seg={6} p={[x, 0, z]} c="#9aa0a6" metal={0.4} />))}
      {[0.8, 1.6, 2.35].map((y) => (
        <B key={y} s={[0.62, 0.05, 1.55]} p={[0, y, 0]} c="#b5874f" r={0.01} />
      ))}
      <B s={[0.04, 1.8, 0.04]} p={[0.27, 0.3, 0]} rot={[0.85, 0, 0]} c="#9aa0a6" r={0} />
    </group>
  )
}

/** A thin glowing frame around the lot: pulses when selected, steady on hover. */
function Outline({ selected, hover }: { selected: boolean; hover: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const s = selected && !reducedMotion ? 1 + Math.sin(clock.elapsedTime * 4) * 0.006 : 1
    ref.current.scale.set(s, 1, s)
  })
  if (!selected && !hover) return null
  const c = selected ? '#ffd23f' : '#fff3c0'
  const t = selected ? 0.14 : 0.08
  return (
    <group ref={ref} position={[0, 0.07, 0]}>
      <B s={[LOT + t, 0.05, t]} p={[0, 0, H]} c={c} emit={c} r={0} shadow={false} />
      <B s={[LOT + t, 0.05, t]} p={[0, 0, -H]} c={c} emit={c} r={0} shadow={false} />
      <B s={[t, 0.05, LOT + t]} p={[H, 0, 0]} c={c} emit={c} r={0} shadow={false} />
      <B s={[t, 0.05, LOT + t]} p={[-H, 0, 0]} c={c} emit={c} r={0} shadow={false} />
    </group>
  )
}

interface LotProps {
  spot: LotSpot
  building: BuildingState
  /** District growth stage, for landscaping. */
  tier: number
  selected: boolean
  onSelect: () => void
}

/** One platform's plot. Its front (+z) faces the street: lawn, a path to the sidewalk, the building, its sign. */
export function Lot({ spot, building, tier, selected, onSelect }: LotProps) {
  const [hover, setHover] = useState(false)
  const { night } = useLook()
  const p = PLATFORMS[building.platform]
  const lv = building.level
  const built = lv > 0
  const lawn = !built ? '#b9a27a' : building.condition === 'neglected' ? '#a5ad7c' : '#7fc06a'
  return (
    <group
      position={[spot.x, 0.16, spot.z]}
      rotation={[0, spot.ry, 0]}
      onClick={(e) => (e.stopPropagation(), onSelect())}
      onPointerOver={(e) => (e.stopPropagation(), setHover(true), (document.body.style.cursor = 'pointer'))}
      onPointerOut={() => (setHover(false), (document.body.style.cursor = ''))}
    >
      {/* curb and lawn */}
      <B s={[LOT, 0.06, LOT]} c="#d9d4c7" r={0.02} shadow={false} />
      <B s={[LOT - 0.24, 0.03, LOT - 0.24]} p={[0, 0.06, 0]} c={lawn} r={0} shadow={false} />
      {built && <B s={[0.9, 0.03, 1.2]} p={[0.2, 0.07, H - 0.6]} c="#e8e2d2" r={0} shadow={false} />}
      <Outline selected={selected} hover={hover && !selected} />

      <group position={[0, 0.09, 0]}>
        <LookContext.Provider value={{ condition: building.condition, night }}>
          {built ? (
            <Pop level={lv}>
              <PlatformBuilding platform={building.platform} level={lv} />
            </Pop>
          ) : (
            <EmptyLot />
          )}
          {built && building.condition === 'neglected' && <Scaffold />}
          {/* landscaping grows with the building and the town */}
          {built && lv >= 3 && (
            <>
              <B s={[LOT - 0.5, 0.36, 0.3]} p={[0, 0, -H + 0.3]} c="#3f8f4c" r={0.12} />
              <B s={[0.3, 0.36, LOT - 1.6]} p={[H - 0.3, 0, -0.55]} c="#3f8f4c" r={0.12} />
            </>
          )}
          {built && tier >= 1 && (
            <>
              <Bush p={[-1.3, 0, H - 0.45]} s={0.8} />
              <Bush p={[1.3, 0, H - 0.45]} s={0.75} c="#5fb85a" />
            </>
          )}
          {built && lv >= 5 && (
            <>
              <Planter p={[-0.95, 0, H - 0.4]} s={[0.7, 0.36]} seed={lv * 7 + Math.round(Math.abs(spot.z))} />
              <Planter p={[1.4, 0, H - 0.4]} s={[0.7, 0.36]} seed={lv * 3 + Math.round(Math.abs(spot.x)) + Math.round(Math.abs(spot.z))} />
            </>
          )}
        </LookContext.Provider>
        {built && building.condition === 'thriving' && <Flag p={[H - 0.4, 0, -H + 0.45]} c={p.color} h={2.2} />}
      </group>

      {/* street sign at the front corner (local +x), the same corner on every lot */}
      <Cy r={0.045} h={1.55} seg={8} p={[H - 0.3, 0.06, H - 0.3]} c="#5d646b" metal={0.4} rough={0.4} />
      <SignBoard
        position={[H - 0.3, 2.05, H - 0.3]}
        height={0.8}
        text={p.name}
        badge={built ? String(lv) : undefined}
        note={built ? undefined : 'Empty lot'}
        variant={selected || hover ? 'selected' : 'blade'}
      />
    </group>
  )
}
