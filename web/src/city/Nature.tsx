// What fills the island around the districts: forest at first, cleared for houses as the
// town grows, then a park, a fountain and finally a skyline of towers.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B, Block, Co, Cy, Gable, Sp, Win, geo, reducedMotion, rng, shade } from './kit.tsx'
import { AC, Bench, Lamp, Tree } from './props.tsx'
import { HOUSES_AT_TIER, SLAB, type CityLayout, type TreeSpot } from './layout.ts'

/* ---------- forest, drawn as a handful of instanced meshes ---------- */

interface Part {
  geo: THREE.BufferGeometry
  /** Offset from the tree's base and scale, before the tree's own scale. */
  off: [number, number, number]
  scale: [number, number, number]
  color: (t: TreeSpot) => string
}

const trunk = () => geo('ftrunk', () => new THREE.CylinderGeometry(0.07, 0.11, 0.75, 6).translate(0, 0.375, 0))
const ball = (r: number) => geo(`fball${r}`, () => new THREE.IcosahedronGeometry(r, 1))
const cone = (r: number, h: number) => geo(`fcone${r},${h}`, () => new THREE.ConeGeometry(r, h, 7).translate(0, h / 2, 0))

function partsFor(kind: TreeSpot['kind']): Part[] {
  const bark = () => '#7a5a3c'
  const leaf = (t: TreeSpot) => t.color
  const light = (t: TreeSpot) => shade(t.color, 0.07)
  if (kind === 'pine')
    return [
      { geo: trunk(), off: [0, 0, 0], scale: [1, 0.6, 1], color: bark },
      { geo: cone(0.72, 1.1), off: [0, 0.3, 0], scale: [1, 1, 1], color: leaf },
      { geo: cone(0.54, 0.95), off: [0, 0.85, 0], scale: [1, 1, 1], color: light },
      { geo: cone(0.34, 0.75), off: [0, 1.4, 0], scale: [1, 1, 1], color: leaf },
    ]
  if (kind === 'tall')
    return [
      { geo: trunk(), off: [0, 0, 0], scale: [0.85, 0.8, 0.85], color: bark },
      { geo: ball(0.5), off: [0, 1.45, 0], scale: [0.85, 1.75, 0.85], color: leaf },
    ]
  return [
    { geo: trunk(), off: [0, 0, 0], scale: [1, 1, 1], color: bark },
    { geo: ball(0.62), off: [0, 1.2, 0], scale: [1, 1, 1], color: leaf },
    { geo: ball(0.42), off: [0.28, 1.5, 0.12], scale: [1, 1, 1], color: light },
  ]
}

const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true })

function InstancedPart({ part, trees }: { part: Part; trees: TreeSpot[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    trees.forEach((t, i) => {
      const cos = Math.cos(t.ry)
      const sin = Math.sin(t.ry)
      const [ox, oy, oz] = part.off
      o.position.set(t.x + (ox * cos + oz * sin) * t.s, oy * t.s, t.z + (-ox * sin + oz * cos) * t.s)
      o.rotation.set(0, t.ry, 0)
      o.scale.set(part.scale[0] * t.s, part.scale[1] * t.s, part.scale[2] * t.s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, c.set(part.color(t)))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [part, trees])
  return <instancedMesh ref={ref} args={[part.geo, leafMat, trees.length]} castShadow receiveShadow />
}

function Forest({ trees }: { trees: TreeSpot[] }) {
  const groups = useMemo(() => {
    const kinds: TreeSpot['kind'][] = ['round', 'pine', 'tall', 'blossom']
    return kinds.map((k) => ({ k, trees: trees.filter((t) => t.kind === k), parts: partsFor(k) })).filter((g) => g.trees.length)
  }, [trees])
  return (
    <>
      {groups.map((g) => g.parts.map((p, i) => <InstancedPart key={`${g.k}${i}${g.trees.length}`} part={p} trees={g.trees} />))}
    </>
  )
}

/* ---------- houses ---------- */

function House({ h }: { h: CityLayout['houses'][number] }) {
  const r = rng(h.seed)
  const w = 1.7 + r() * 0.5
  const d = 1.5 + r() * 0.3
  const tall = r() > 0.6
  const wallH = tall ? 1.5 : 0.95
  const garage = r() > 0.55
  return (
    <group position={[h.x, 0, h.z]} rotation={[0, h.ry, 0]} scale={h.s}>
      {/* little yard and front path */}
      <B s={[w + 0.9, 0.04, d + 1.3]} p={[0, 0, 0.3]} c="#88c56e" r={0} shadow={false} />
      <B s={[0.4, 0.05, 0.7]} p={[0.15, 0, d / 2 + 0.45]} c="#e6e0d0" r={0} shadow={false} />
      <B s={[w, wallH, d]} p={[0, 0.04, 0]} c={h.color} r={0.04} />
      <Gable s={[d + 0.3, 0.7, w + 0.25]} p={[0, wallH + 0.04, 0]} turn c={h.roof} />
      <B s={[0.32, 0.55, 0.04]} p={[0.15, 0.04, d / 2]} c={shade(h.roof, -0.1)} r={0.01} />
      <Win s={[0.36, 0.3, 0.04]} p={[-w / 2 + 0.45, 0.42, d / 2]} />
      {tall && <Win s={[0.36, 0.3, 0.04]} p={[0.15, 1.0, d / 2]} />}
      {tall && <Win s={[0.36, 0.3, 0.04]} p={[-w / 2 + 0.45, 1.0, d / 2]} />}
      <B s={[0.22, 0.6, 0.22]} p={[w / 2 - 0.35, wallH + 0.2, -0.2]} c="#a39d93" r={0.02} />
      {garage && (
        <group position={[w / 2 + 0.5, 0, 0.1]}>
          <B s={[0.9, 0.7, 1.2]} p={[0, 0.04, 0]} c={shade(h.color, -0.06)} r={0.03} />
          <B s={[0.96, 0.08, 1.26]} p={[0, 0.74, 0]} c={h.roof} r={0.02} />
          <B s={[0.66, 0.5, 0.04]} p={[0, 0.04, 0.6]} c="#eceae3" r={0.01} />
        </group>
      )}
    </group>
  )
}

const APT = ['#ef8354', '#4f9dde', '#f2c14e', '#7fc8a9', '#e56b8f', '#9b8ae6', '#f4efe6']
/** Mid-rise apartments: what the inner suburbs become in a metropolis. */
function Apartment({ h, i }: { h: CityLayout['houses'][number]; i: number }) {
  const r = rng(h.seed + 5)
  const ht = 3 + r() * 3.4
  const wall = APT[i % APT.length]
  return (
    <group position={[h.x, 0, h.z]} rotation={[0, h.ry, 0]}>
      <B s={[2.6, 0.12, 2.5]} c="#d9d4c7" r={0.03} />
      <Block s={[2.1, ht, 1.9]} p={[0, 0.12, 0]} wall={wall} style={i % 2 ? 'band' : 'grid'} floor={0.7} bay={0.55} />
      <B s={[0.9, 0.08, 0.5]} p={[0, 0.85, 1.12]} c={shade(wall, -0.2)} r={0.02} />
      {r() > 0.5 ? <AC p={[0.45, ht + 0.24, -0.3]} /> : <B s={[1.4, 0.06, 1.1]} p={[0, ht + 0.24, 0]} c="#6fb35a" r={0.02} />}
    </group>
  )
}

/* ---------- skyline ---------- */

function Tower({ t }: { t: CityLayout['towers'][number] }) {
  const r = rng(t.seed + 91)
  const step = r() > 0.5
  const top = step ? t.h * 0.72 : t.h
  const roof = shade(t.color, -0.15)
  return (
    <group position={[t.x, 0, t.z]} rotation={[0, t.ry, 0]}>
      <B s={[t.w + 0.6, 0.2, t.w + 0.6]} c="#cfc9bb" r={0.04} />
      <Block s={[t.w, top, t.w]} p={[0, 0.2, 0]} wall={t.color} style={t.style} roof={roof} floor={0.8} bay={0.65} />
      {step && <Block s={[t.w * 0.7, t.h - top, t.w * 0.7]} p={[0, 0.32 + top, 0]} wall={t.color} style={t.style} roof={roof} floor={0.8} bay={0.65} />}
      {r() > 0.55 ? (
        <>
          <Cy r={0.05} h={2.2} seg={6} p={[0, t.h + 0.45, 0]} c="#d8d8d2" metal={0.5} />
          <Sp r={0.1} p={[0, t.h + 2.7, 0]} c="#ff4d3d" emit="#ff2a1a" shadow={false} />
        </>
      ) : (
        <>
          <AC p={[t.w * 0.2, t.h + 0.32, 0]} />
          <AC p={[-t.w * 0.2, t.h + 0.32, 0.2]} />
        </>
      )}
    </group>
  )
}

/* ---------- park and fountain ---------- */

function Park({ layout, tier }: { layout: CityLayout; tier: number }) {
  const { x, z, r } = layout.park
  const face = -Math.atan2(z, x) - Math.PI / 2
  return (
    <group position={[x, 0, z]} rotation={[0, face, 0]}>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[r, 40]} />
        <meshStandardMaterial color="#95d27a" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[r * 0.62, r * 0.62 + 0.5, 40]} />
        <meshStandardMaterial color="#e6dcc4" roughness={1} />
      </mesh>
      {/* pond */}
      <mesh position={[r * 0.12, 0.06, -r * 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.35, 1, 1]}>
        <circleGeometry args={[r * 0.36, 32]} />
        <meshStandardMaterial color="#4fb9d8" roughness={0.08} metalness={0.2} />
      </mesh>
      <B s={[r * 0.55, 0.08, 0.5]} p={[r * 0.12, 0.06, -r * 0.05]} c="#b98a56" r={0.02} />
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + 0.4
        return <Tree key={i} p={[Math.cos(a) * r * 0.82, 0, Math.sin(a) * r * 0.82]} kind={i % 3 === 0 ? 'blossom' : i % 3 === 1 ? 'round' : 'tall'} s={0.8} />
      })}
      <Bench p={[0, 0.03, r * 0.5]} ry={Math.PI} />
      <Bench p={[-r * 0.5, 0.03, 0]} ry={Math.PI / 2} />
      {tier >= 4 && (
        <group position={[-r * 0.42, 0.03, -r * 0.42]}>
          <Cy r={0.9} h={0.15} seg={8} c="#e6e0d0" />
          {Array.from({ length: 6 }, (_, i) => (
            <Cy key={i} r={0.05} h={1.0} seg={6} p={[Math.cos((i / 6) * 6.28) * 0.75, 0.15, Math.sin((i / 6) * 6.28) * 0.75]} c="#ffffff" />
          ))}
          <Co r={1.05} h={0.6} seg={8} p={[0, 1.15, 0]} c="#e04f3f" />
        </group>
      )}
      {tier >= 3 && <Lamp p={[r * 0.62, 0.03, 0]} ry={Math.PI} />}
    </group>
  )
}

function Fountain({ layout }: { layout: CityLayout }) {
  const a = layout.gapAngle
  const drops = useRef<THREE.InstancedMesh>(null)
  const N = 24
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const m = drops.current
    if (!m) return
    const t = reducedMotion ? 0.3 : clock.elapsedTime
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2
      const f = (t * 0.8 + (i % 4) / 4) % 1
      const rr = 0.2 + f * 0.9
      o.position.set(Math.cos(ang) * rr, 1.75 + f * 0.9 - f * f * 1.75, Math.sin(ang) * rr)
      o.scale.setScalar(1 - f * 0.5)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <group position={[Math.cos(a) * 6.8, SLAB, Math.sin(a) * 6.8]}>
      <Cy r={1.7} h={0.42} seg={24} c="#e4ddcc" />
      <Cy r={1.48} h={0.05} seg={24} p={[0, 0.36, 0]} c="#5cc6e4" rough={0.08} metal={0.2} />
      <Cy r={0.18} h={1.2} seg={12} p={[0, 0.36, 0]} c="#e4ddcc" />
      <Cy r={[0.75, 0.3]} h={0.22} seg={20} p={[0, 1.4, 0]} c="#e4ddcc" />
      <Cy r={0.62} h={0.04} seg={20} p={[0, 1.6, 0]} c="#5cc6e4" rough={0.08} metal={0.2} />
      <instancedMesh ref={drops} args={[geo('drop', () => new THREE.IcosahedronGeometry(0.06, 0)), undefined, N]} frustumCulled={false}>
        <meshStandardMaterial color="#d9f4ff" emissive="#7fd7f2" emissiveIntensity={0.5} roughness={0.1} />
      </instancedMesh>
    </group>
  )
}

/** Forest, suburbs, park, fountain and skyline, each appearing at its stage. */
export function Nature({ layout, tier }: { layout: CityLayout; tier: number }) {
  const houses = HOUSES_AT_TIER[tier] ?? 0
  const trees = useMemo(
    () => layout.trees.filter((t) => !(t.house >= 0 && t.house < houses) && !(t.skyline && tier >= 5)),
    [layout, houses, tier],
  )
  return (
    <>
      <Forest trees={trees} />
      {layout.houses.slice(0, houses).map((h, i) => (tier >= 5 && i < 14 ? <Apartment key={i} h={h} i={i} /> : <House key={i} h={h} />))}
      {tier >= 3 && <Park layout={layout} tier={tier} />}
      {tier >= 3 && <Fountain layout={layout} />}
      {tier >= 5 && layout.towers.map((t, i) => <Tower key={i} t={t} />)}
    </>
  )
}
