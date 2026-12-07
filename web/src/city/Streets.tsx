// Roads and the central plaza. Each district's main street runs on as an avenue to the
// plaza; from the City stage a ring road circles the town and every avenue reaches it.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { B, Cy, geo, rng } from './kit.tsx'
import { Bench, Lamp, Planter, Tree } from './props.tsx'
import { DISTRICT_D, PLAZA_R, SLAB, STREET_W, WALK_W, type CityLayout } from './layout.ts'

const ASPHALT = '#40464d'
const DIRT = '#b49668'

let paving: THREE.CanvasTexture | null = null
function pavingTexture() {
  if (paving) return paving
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#cfc8b8'
  ctx.fillRect(0, 0, 256, 256)
  const rand = rng(8)
  const tones = ['#e9e3d5', '#e2dccc', '#ece7da', '#ddd6c6', '#e6dfcf']
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)]
      const off = y % 2 ? 16 : 0
      ctx.fillRect(x * 32 + off + 1.5, y * 32 + 1.5, 29, 29)
      ctx.fillRect(x * 32 + off - 256 + 1.5, y * 32 + 1.5, 29, 29)
    }
  }
  paving = new THREE.CanvasTexture(c)
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping
  paving.repeat.set(5, 5)
  paving.colorSpace = THREE.SRGBColorSpace
  paving.anisotropy = 8
  return paving
}

/** A straight piece of road running out from the centre, between two radii, with sidewalks. */
function Avenue({ angle, from, to, paved, walks }: { angle: number; from: number; to: number; paved: boolean; walks: boolean }) {
  const len = to - from
  if (len <= 0.1) return null
  const mid = (from + to) / 2
  const dashes = Math.floor(len / 1.6)
  return (
    <group rotation={[0, -angle, 0]}>
      <B s={[len, SLAB, paved ? STREET_W : STREET_W * 0.7]} p={[mid, 0, 0]} c={paved ? ASPHALT : DIRT} r={0} shadow={false} />
      {paved &&
        Array.from({ length: dashes }, (_, k) => (
          <B key={k} s={[0.7, 0.006, 0.1]} p={[from + 0.8 + k * 1.6, SLAB, 0]} c="#f3efe2" r={0} shadow={false} />
        ))}
      {walks &&
        [-1, 1].map((s) => (
          <B key={s} s={[len, SLAB + 0.07, WALK_W]} p={[mid, 0, s * (STREET_W / 2 + WALK_W / 2)]} c="#e9e5da" r={0} shadow={false} />
        ))}
    </group>
  )
}

function annulus(inner: number, outer: number, h: number) {
  const s = new THREE.Shape()
  s.absarc(0, 0, outer, 0, Math.PI * 2, false)
  const hole = new THREE.Path()
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true)
  s.holes.push(hole)
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 120 })
  g.rotateX(-Math.PI / 2)
  return g
}

function RingRoad({ r }: { r: number }) {
  const dashRef = useRef<THREE.InstancedMesh>(null)
  const count = Math.floor((2 * Math.PI * r) / 1.8)
  useEffect(() => {
    const m = dashRef.current
    if (!m) return
    const o = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      o.position.set(Math.cos(a) * r, SLAB + 0.004, Math.sin(a) * r)
      o.rotation.set(0, -a, 0)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, [count, r])
  const road = geo(`ring${r.toFixed(2)}`, () => annulus(r - STREET_W * 0.75, r + STREET_W * 0.75, SLAB))
  const walkIn = geo(`ringw${r.toFixed(2)}`, () => annulus(r - STREET_W * 0.75 - WALK_W * 0.8, r - STREET_W * 0.75, SLAB + 0.07))
  const walkOut = geo(`ringo${r.toFixed(2)}`, () => annulus(r + STREET_W * 0.75, r + STREET_W * 0.75 + WALK_W * 0.8, SLAB + 0.07))
  return (
    <group>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color={ASPHALT} roughness={0.9} />
      </mesh>
      <mesh geometry={walkIn} receiveShadow>
        <meshStandardMaterial color="#e9e5da" roughness={0.9} />
      </mesh>
      <mesh geometry={walkOut} receiveShadow>
        <meshStandardMaterial color="#e9e5da" roughness={0.9} />
      </mesh>
      <instancedMesh ref={dashRef} args={[geo('dash', () => new THREE.BoxGeometry(0.1, 0.006, 0.8)), undefined, count]} frustumCulled={false}>
        <meshStandardMaterial color="#f3c623" roughness={0.6} />
      </instancedMesh>
    </group>
  )
}

/** The central square around the town hall. Dirt at first, then paving, then a dressed civic plaza. */
function Plaza({ layout, tier }: { layout: CityLayout; tier: number }) {
  const avenues = layout.districts.map((d) => d.angle)
  const clear = (a: number, pad = 0.32) => avenues.every((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > pad)
  const decor = useMemo(() => {
    const out: number[] = []
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + 0.1
      if (clear(a) && Math.abs(Math.atan2(Math.sin(a - layout.gapAngle), Math.cos(a - layout.gapAngle))) > 0.35) out.push(a)
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout])
  const paved = tier >= 1
  return (
    <group>
      <mesh position={[0, SLAB / 2, 0]} receiveShadow>
        <cylinderGeometry args={[PLAZA_R, PLAZA_R + 0.15, SLAB, 72]} />
        {paved ? <meshStandardMaterial map={pavingTexture()} roughness={0.9} /> : <meshStandardMaterial color="#c9ad7d" roughness={1} />}
      </mesh>
      {tier >= 3 && (
        <>
          {/* inlaid rings */}
          <mesh position={[0, SLAB + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <ringGeometry args={[5.6, 5.9, 72]} />
            <meshStandardMaterial color="#127a52" roughness={0.7} />
          </mesh>
          <mesh position={[0, SLAB + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <ringGeometry args={[PLAZA_R - 0.45, PLAZA_R - 0.2, 72]} />
            <meshStandardMaterial color="#f3c623" roughness={0.6} />
          </mesh>
        </>
      )}
      {tier >= 2 &&
        decor.map((a, i) => {
          const r = PLAZA_R - 1.2
          const x = Math.cos(a) * r
          const z = Math.sin(a) * r
          const face = -a - Math.PI / 2
          return (
            <group key={a} position={[x, SLAB, z]} rotation={[0, face, 0]}>
              {i % 2 === 0 ? (
                tier >= 3 ? (
                  <>
                    <Planter p={[0, 0, 0]} s={[1.5, 0.8]} seed={i + 3} />
                    <Tree p={[0, 0.3, 0]} kind={i % 4 ? 'round' : 'blossom'} s={0.7} />
                  </>
                ) : (
                  <Tree p={[0, 0, 0]} kind="round" s={0.75} />
                )
              ) : (
                <>
                  <Bench p={[0, 0, 0.2]} ry={Math.PI} />
                  <Lamp p={[0.9, 0, 0.4]} ry={Math.PI / 2} />
                </>
              )}
            </group>
          )
        })}
      {/* bollards across each avenue mouth */}
      {tier >= 3 &&
        avenues.flatMap((a) =>
          [-1.5, -0.5, 0.5, 1.5].map((o) => (
            <Cy
              key={`${a}${o}`}
              r={0.08}
              h={0.45}
              seg={10}
              p={[Math.cos(a) * (PLAZA_R - 0.15) - Math.sin(a) * o * 0.9, SLAB, Math.sin(a) * (PLAZA_R - 0.15) + Math.cos(a) * o * 0.9]}
              c="#30363a"
              metal={0.4}
              rough={0.4}
            />
          )),
        )}
    </group>
  )
}

export function Streets({ layout, tier }: { layout: CityLayout; tier: number }) {
  const paved = tier >= 1
  const inner = layout.R - DISTRICT_D / 2
  const outer = layout.R + DISTRICT_D / 2
  return (
    <>
      <Plaza layout={layout} tier={tier} />
      {layout.districts.map((d, i) => (
        <group key={i}>
          <Avenue angle={d.angle} from={PLAZA_R - 0.1} to={inner + 0.05} paved={paved} walks={paved} />
          {tier >= 4 && <Avenue angle={d.angle} from={outer - 0.05} to={layout.ring - STREET_W * 0.75 + 0.1} paved walks />}
        </group>
      ))}
      {tier >= 4 && <RingRoad r={layout.ring} />}
    </>
  )
}
