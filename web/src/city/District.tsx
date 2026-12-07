import { useMemo } from 'react'
import type { DistrictState } from '../../../shared/city.ts'
import type { PlatformId } from '../../../shared/platforms.ts'
import { B, Cy, shade, rng } from './kit.tsx'
import { Bench, Car, Lamp, Tree } from './props.tsx'
import { DISTRICT_D, DISTRICT_W, LOT, LOT_SPOTS, PARK_SPOT, SLAB, STREET_W, WALK_W, type DistrictSpot } from './layout.ts'
import { Lot } from './Lot.tsx'
import { SignBoard } from './SignBoard.tsx'

interface Props {
  district: DistrictState
  spot: DistrictSpot
  tier: number
  selected: PlatformId | null
  onSelect: (platform: PlatformId) => void
}

const HALF_D = DISTRICT_D / 2
const WALK_X = STREET_W / 2 + WALK_W / 2
const PAINT = ['#e04f3f', '#f4f2ea', '#2f6fdb', '#f3c623', '#3b4248', '#19a974', '#ff8a3d']

/** The gateway where a district's street leaves the plaza: two pillars and a beam in the business colour. */
function Gateway({ color, name }: { color: string; name: string }) {
  const x = STREET_W / 2 + WALK_W + 0.25
  return (
    <group position={[0, SLAB, -HALF_D + 0.3]}>
      {[-x, x].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          <B s={[0.5, 0.3, 0.5]} c="#d9d4c7" r={0.04} />
          <B s={[0.34, 2.9, 0.34]} p={[0, 0.3, 0]} c={color} r={0.06} rough={0.45} />
          <B s={[0.46, 0.14, 0.46]} p={[0, 3.2, 0]} c={shade(color, 0.25)} r={0.04} />
        </group>
      ))}
      <B s={[2 * x + 0.5, 0.42, 0.3]} p={[0, 2.85, 0]} c={color} r={0.08} rough={0.45} />
      <B s={[2 * x - 0.4, 0.08, 0.32]} p={[0, 2.98, 0]} c="#ffffff" emit={shade(color, 0.3)} r={0.02} shadow={false} />
      <SignBoard position={[0, 4.1, 0]} height={1.0} text={name} variant="district" color={color} onTop />
    </group>
  )
}

/** The spare lot at the far end of the street: grass and trees once the district is paved, until then bare ground. */
function PocketPark({ paved }: { paved: boolean }) {
  return (
    <group position={[PARK_SPOT.x, SLAB, PARK_SPOT.z]} rotation={[0, PARK_SPOT.ry, 0]}>
      <B s={[LOT - 0.6, 0.06, LOT - 0.6]} c={paved ? '#7cc95f' : '#c8a878'} r={0.02} shadow={false} />
      {paved && (
        <>
          <B s={[0.9, 0.065, LOT - 0.6]} p={[0, 0.005, 0]} c="#e2d6b8" r={0.01} shadow={false} />
          <Tree p={[-1.5, 0.06, -1.4]} kind="round" s={1.1} />
          <Tree p={[1.6, 0.06, -1.2]} kind="pine" s={1.0} />
          <Tree p={[1.4, 0.06, 1.5]} kind="blossom" s={0.9} />
          <Bench p={[-1.0, 0.06, 1.2]} ry={Math.PI / 2} />
        </>
      )}
    </group>
  )
}

/** A business's part of town: a main street with four lots on one side and three on the other, all facing it. */
export function District({ district, spot, tier, selected, onSelect }: Props) {
  const paved = tier >= 1
  const cars = useMemo(() => {
    const rand = rng(district.id * 31 + 7)
    return [-12.1, -6.2, -0.8, 4.9, 9.6, 12.8].map((z, i) => ({ z, side: i % 2 ? 1 : -1, c: PAINT[Math.floor(rand() * PAINT.length)] }))
  }, [district.id])
  const dashes = Math.floor(DISTRICT_D / 1.6)
  return (
    <group position={[spot.x, 0, spot.z]} rotation={[0, spot.ry, 0]}>
      {/* colour rim, then the district's paving */}
      <B s={[DISTRICT_W + 0.5, 0.1, DISTRICT_D + 0.5]} c={district.color} r={0.05} shadow={false} />
      <B s={[DISTRICT_W, SLAB, DISTRICT_D]} c={paved ? '#d7d2c4' : '#c9b48d'} r={0.03} shadow={false} />

      {/* main street */}
      <B s={[STREET_W, 0.012, DISTRICT_D]} p={[0, SLAB, 0]} c={paved ? '#40464d' : '#b49668'} r={0} shadow={false} />
      {paved && (
        <>
          {Array.from({ length: dashes }, (_, k) => (
            <B key={k} s={[0.1, 0.006, 0.7]} p={[0, SLAB + 0.012, -HALF_D + 0.8 + k * 1.6]} c="#f3efe2" r={0} shadow={false} />
          ))}
          {/* crosswalks at both ends */}
          {[-HALF_D + 0.9, HALF_D - 0.9].flatMap((z) =>
            Array.from({ length: 6 }, (_, k) => (
              <B key={`${z}${k}`} s={[0.26, 0.007, 1.1]} p={[-STREET_W / 2 + 0.3 + k * 0.4, SLAB + 0.012, z]} c="#f7f4ea" r={0} shadow={false} />
            )),
          )}
          {/* sidewalks with a curb */}
          {[-1, 1].map((side) => (
            <group key={side}>
              <B s={[WALK_W, 0.07, DISTRICT_D]} p={[side * WALK_X, SLAB, 0]} c="#e9e5da" r={0.01} shadow={false} />
              <B s={[0.08, 0.075, DISTRICT_D]} p={[side * (STREET_W / 2 + 0.04), SLAB, 0]} c="#b9b4a8" r={0} shadow={false} />
            </group>
          ))}
        </>
      )}

      {district.buildings.map((b, i) => (
        <Lot key={b.platform} spot={LOT_SPOTS[i]} building={b} tier={tier} selected={selected === b.platform} onSelect={() => onSelect(b.platform)} />
      ))}
      <PocketPark paved={paved} />

      {/* street life */}
      {tier >= 2 &&
        [-1, 1].map((side) => (
          <group key={side}>
            {[-HALF_D + 2.2, -7, 0, 7, HALF_D - 2.2].map((z, k) =>
              k % 2 === (side > 0 ? 0 : 1) ? (
                <Lamp key={z} p={[side * (STREET_W / 2 + 0.25), SLAB + 0.07, z]} ry={side > 0 ? Math.PI : 0} />
              ) : (
                <group key={z} position={[side * (WALK_X + 0.1), SLAB + 0.07, z]}>
                  <Cy r={0.32} h={0.05} seg={12} c="#7b6a55" shadow={false} />
                  <Tree p={[0, 0.03, 0]} kind={k % 2 ? 'round' : 'tall'} s={0.72} />
                </group>
              ),
            )}
            <Bench p={[side * (WALK_X + 0.25), SLAB + 0.07, side * 1.6]} ry={side > 0 ? -Math.PI / 2 : Math.PI / 2} />
          </group>
        ))}
      {tier >= 3 && cars.map((c, i) => <Car key={i} p={[c.side * (STREET_W / 2 - 0.4), SLAB, c.z]} ry={c.side > 0 ? Math.PI / 2 : -Math.PI / 2} c={c.c} />)}

      <Gateway color={district.color} name={district.name} />
    </group>
  )
}
