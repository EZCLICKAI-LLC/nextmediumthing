// Townspeople and traffic. They arrive as the town grows.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { B, Sp, reducedMotion, rng } from './kit.tsx'
import { Car } from './props.tsx'
import { DISTRICT_D, PLAZA_R, SLAB, STREET_W, WALK_W, toWorld, type CityLayout } from './layout.ts'

const PEOPLE_AT_TIER = [0, 4, 14, 26, 40, 56]
const CARS_AT_TIER = [0, 0, 0, 2, 10, 16]
const SHIRTS = ['#ff4d6d', '#2f6fdb', '#f3c623', '#19a974', '#ff8a3d', '#8e5cf7', '#f4f2ea', '#25c6d6']
const SKIN = ['#f1c9a5', '#d9a47a', '#a8724a', '#7a4f32', '#f6d7bd']
const PAINT = ['#e04f3f', '#f4f2ea', '#2f6fdb', '#f3c623', '#3b4248', '#19a974', '#ff8a3d', '#8e5cf7']

function Person({ shirt, skin, pants }: { shirt: string; skin: string; pants: string }) {
  return (
    <group>
      <B s={[0.16, 0.26, 0.11]} c={pants} r={0.03} shadow={false} />
      <B s={[0.22, 0.26, 0.14]} p={[0, 0.24, 0]} c={shirt} r={0.05} shadow={false} />
      <Sp r={0.085} p={[0, 0.6, 0]} c={skin} shadow={false} />
    </group>
  )
}

/** People strolling the sidewalks and the plaza. */
function People({ layout, tier }: { layout: CityLayout; tier: number }) {
  const count = PEOPLE_AT_TIER[tier] ?? 0
  const walkers = useMemo(() => {
    const rand = rng(99)
    return Array.from({ length: 56 }, (_, i) => ({
      where: rand(),
      district: Math.floor(rand() * 1000),
      side: rand() > 0.5 ? 1 : -1,
      lane: (rand() - 0.5) * 0.5,
      phase: rand() * Math.PI * 2,
      speed: 0.05 + rand() * 0.05,
      shirt: SHIRTS[i % SHIRTS.length],
      skin: SKIN[Math.floor(rand() * SKIN.length)],
      pants: rand() > 0.5 ? '#2d3a4f' : '#4a4038',
    }))
  }, [])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    const time = reducedMotion ? 0 : clock.elapsedTime
    const n = layout.districts.length
    for (let i = 0; i < count; i++) {
      const g = refs.current[i]
      const w = walkers[i]
      if (!g) continue
      const s = time * w.speed + w.phase
      const bob = reducedMotion ? 0 : Math.abs(Math.sin(time * 7 + i)) * 0.035
      if (n === 0 || w.where < 0.3) {
        // a slow loop around the plaza
        const a = w.phase + s * 0.6 * w.side
        const r = PLAZA_R - 1.9 + w.lane
        g.position.set(Math.cos(a) * r, SLAB + bob, Math.sin(a) * r)
        g.rotation.y = -a + (w.side > 0 ? Math.PI : 0)
        continue
      }
      // up and down one side of a district's main street
      const d = layout.districts[w.district % n]
      const span = DISTRICT_D / 2 - 0.6
      const tri = (2 / Math.PI) * Math.asin(Math.sin(s)) // -1..1, back and forth at even speed
      const lz = tri * span
      const lx = w.side * (STREET_W / 2 + WALK_W / 2 + w.lane * 0.6)
      const [x, z] = toWorld(d, lx, lz)
      g.position.set(x, SLAB + 0.07 + bob, z)
      const heading = Math.cos(s) >= 0 ? 0 : Math.PI
      g.rotation.y = d.ry + heading
    }
  })
  return (
    <>
      {walkers.slice(0, count).map((w, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <Person shirt={w.shirt} skin={w.skin} pants={w.pants} />
        </group>
      ))}
    </>
  )
}

/** Traffic: round the ring road once there is one, otherwise up and down the main streets. */
function Traffic({ layout, tier }: { layout: CityLayout; tier: number }) {
  const count = layout.districts.length ? (CARS_AT_TIER[tier] ?? 0) : 0
  const cars = useMemo(() => {
    const rand = rng(17)
    return Array.from({ length: 16 }, (_, i) => ({ dir: i % 2 ? 1 : -1, phase: rand(), speed: 0.85 + rand() * 0.4, c: PAINT[i % PAINT.length], district: i }))
  }, [])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    const time = reducedMotion ? 0 : clock.elapsedTime
    const n = layout.districts.length
    for (let i = 0; i < count; i++) {
      const g = refs.current[i]
      const c = cars[i]
      if (!g || !n) continue
      if (tier >= 4 && i % 3 !== 2) {
        const r = layout.ring + c.dir * 0.65
        const a = c.phase * Math.PI * 2 + c.dir * time * ((2.6 * c.speed) / layout.ring)
        g.position.set(r * Math.cos(a), SLAB, r * Math.sin(a))
        // the car's nose is local +x; point it along the direction of travel
        g.rotation.y = -a + (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2)
      } else {
        const d = layout.districts[c.district % n]
        const span = DISTRICT_D / 2 + 1.5
        const s = c.phase * 10 + time * 0.12 * c.speed
        const tri = (2 / Math.PI) * Math.asin(Math.sin(s))
        const forward = Math.cos(s) >= 0
        const lx = forward ? -0.6 : 0.6
        const [x, z] = toWorld(d, lx, tri * span)
        g.position.set(x, SLAB, z)
        g.rotation.y = d.ry + (forward ? -Math.PI / 2 : Math.PI / 2)
      }
    }
  })
  return (
    <>
      {cars.slice(0, count).map((c, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <Car p={[0, 0, 0]} c={c.c} />
        </group>
      ))}
    </>
  )
}

export function Life({ layout, tier }: { layout: CityLayout; tier: number }) {
  return (
    <>
      <People layout={layout} tier={tier} />
      <Traffic layout={layout} tier={tier} />
    </>
  )
}
