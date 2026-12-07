// The building kit. Every shape sits ON its `p` (x, base height, z), so floors and
// roofs stack naturally. Geometries and materials are cached and shared: a grown city
// has thousands of parts but only a few hundred distinct materials and shapes.
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Condition } from '../../../shared/city.ts'
import { facadeMaterial, type FacadeStyle } from './facade.ts'

export type V3 = [number, number, number]

interface Look {
  condition: Condition
  night: boolean
}
export const LookContext = createContext<Look>({ condition: 'steady', night: false })
export const useLook = () => useContext(LookContext)

export const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- colour ---------- */

const scratch = new THREE.Color()
const hsl = { h: 0, s: 0, l: 0 }
/** A lighter (amt > 0) or darker (amt < 0) version of a colour. */
export function shade(c: string, amt: number): string {
  scratch.set(c).getHSL(hsl)
  scratch.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)))
  return '#' + scratch.getHexString()
}

const GRAY = new THREE.Color('#8e8c86')
const tints = new Map<string, string>()
/** Neglected buildings lose their colour. */
export function tint(c: string, condition: Condition): string {
  if (condition !== 'neglected') return c
  let t = tints.get(c)
  if (!t) {
    t = '#' + new THREE.Color(c).lerp(GRAY, 0.6).multiplyScalar(0.88).getHexString()
    tints.set(c, t)
  }
  return t
}

/* ---------- materials ---------- */

export interface MatOpts {
  c: string
  /** Glows with this colour at night (windows, lamps). */
  glow?: string
  /** Always glows: neon and screens. Goes dark on a neglected building. */
  emit?: string
  opacity?: number
  rough?: number
  metal?: number
  flat?: boolean
  map?: THREE.Texture | null
}

const mats = new Map<string, THREE.MeshStandardMaterial>()
export function material(o: MatOpts, condition: Condition, night: boolean): THREE.MeshStandardMaterial {
  const dead = condition === 'neglected'
  const glow = o.emit && !dead ? o.emit : o.glow && night && !dead ? o.glow : null
  const strength = o.emit ? (night ? 2.8 : 1.6) : 2.4
  const key = `${o.c}|${dead}|${glow}|${glow ? strength : 0}|${o.opacity ?? 1}|${o.rough ?? 0.78}|${o.metal ?? 0}|${o.flat ? 1 : 0}|${o.map?.uuid ?? ''}`
  let m = mats.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: o.map ? '#ffffff' : tint(o.c, condition),
      roughness: o.rough ?? 0.78,
      metalness: o.metal ?? 0,
      flatShading: !!o.flat,
      map: o.map ?? null,
    })
    if (o.map && dead) m.color.set('#9a9890')
    if (glow) {
      m.emissive.set(glow)
      m.emissiveIntensity = strength
    }
    if (o.opacity !== undefined && o.opacity < 1) {
      m.transparent = true
      m.opacity = o.opacity
      m.depthWrite = false
    }
    mats.set(key, m)
  }
  return m
}

export function Mat(o: MatOpts) {
  const { condition, night } = useLook()
  return <primitive object={material(o, condition, night)} attach="material" />
}

/* ---------- geometry ---------- */

const geos = new Map<string, THREE.BufferGeometry>()
const k = (n: number) => n.toFixed(3)
export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geos.get(key)
  if (!g) {
    g = make()
    geos.set(key, g)
  }
  return g as T
}
export const boxGeo = (w: number, h: number, d: number) => geo(`b${k(w)},${k(h)},${k(d)}`, () => new THREE.BoxGeometry(w, h, d))

interface ShapeProps extends MatOpts {
  p?: V3
  rot?: V3
  shadow?: boolean
}

/** Box with softly rounded edges. s = [width, height, depth]; r = edge radius, 0 for sharp. */
export function B({ s, p = [0, 0, 0], rot, r, shadow = true, ...m }: ShapeProps & { s: V3; r?: number }) {
  const [w, h, d] = s
  const rad = r ?? Math.min(0.06, Math.min(w, h, d) * 0.2)
  const g = rad > 0.004 ? geo(`rb${k(w)},${k(h)},${k(d)},${k(rad)}`, () => new RoundedBoxGeometry(w, h, d, 2, rad)) : boxGeo(w, h, d)
  return (
    <mesh geometry={g} position={[p[0], p[1] + h / 2, p[2]]} rotation={rot} castShadow={shadow} receiveShadow>
      <Mat {...m} />
    </mesh>
  )
}

/** Cylinder: r = radius or [top, bottom]. */
export function Cy({ r, h, seg = 16, p = [0, 0, 0], rot, shadow = true, flat, ...m }: ShapeProps & { r: number | [number, number]; h: number; seg?: number }) {
  const [rt, rb] = Array.isArray(r) ? r : [r, r]
  const g = geo(`cy${k(rt)},${k(rb)},${k(h)},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg))
  return (
    <mesh geometry={g} position={[p[0], p[1] + h / 2, p[2]]} rotation={rot} castShadow={shadow} receiveShadow>
      <Mat {...m} flat={flat ?? seg <= 6} />
    </mesh>
  )
}

/** Cone. seg = 4 gives a pyramid squared to the axes. */
export function Co({ r, h, seg = 8, p = [0, 0, 0], rot, shadow = true, flat, ...m }: ShapeProps & { r: number; h: number; seg?: number }) {
  const g = geo(`co${k(r)},${k(h)},${seg}`, () => {
    const c = new THREE.ConeGeometry(r, h, seg)
    if (seg === 4) c.rotateY(Math.PI / 4)
    return c
  })
  return (
    <mesh geometry={g} position={[p[0], p[1] + h / 2, p[2]]} rotation={rot} castShadow={shadow} receiveShadow>
      <Mat {...m} flat={flat ?? seg <= 8} />
    </mesh>
  )
}

/** Sphere, centred on p. `half` gives a dome; `low` a faceted, low-poly ball. */
export function Sp({ r, p = [0, 0, 0], half, low, scale, shadow = true, flat, ...m }: ShapeProps & { r: number; half?: boolean; low?: boolean; scale?: V3 }) {
  const g = low
    ? geo(`ico${k(r)}`, () => new THREE.IcosahedronGeometry(r, 1))
    : geo(`sp${k(r)},${half ? 1 : 0}`, () => new THREE.SphereGeometry(r, 24, half ? 8 : 16, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI))
  return (
    <mesh geometry={g} position={p} scale={scale} castShadow={shadow} receiveShadow>
      <Mat {...m} flat={flat ?? !!low} />
    </mesh>
  )
}

/** Pitched roof: a triangular prism w wide and h tall, ridge running front to back (side to side with `turn`). */
export function Gable({ s, p = [0, 0, 0], turn, shadow = true, ...m }: ShapeProps & { s: V3; turn?: boolean }) {
  const [w, h, d] = s
  const g = geo(`gb${k(w)},${k(h)},${k(d)}`, () => {
    const shape = new THREE.Shape()
    shape.moveTo(-w / 2, 0)
    shape.lineTo(w / 2, 0)
    shape.lineTo(0, h)
    shape.closePath()
    const e = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false })
    e.translate(0, 0, -d / 2)
    return e
  })
  return (
    <mesh geometry={g} position={p} rotation={[0, turn ? Math.PI / 2 : 0, 0]} castShadow={shadow} receiveShadow>
      <Mat {...m} flat />
    </mesh>
  )
}

/** Barrel roof: half a cylinder lying along x. */
export function Barrel({ r, len, p = [0, 0, 0], ...m }: ShapeProps & { r: number; len: number }) {
  const g = geo(`br${k(r)},${k(len)}`, () => new THREE.CylinderGeometry(r, r, len, 20, 1, false, 0, Math.PI))
  return (
    <mesh geometry={g} position={p} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
      <Mat {...m} />
    </mesh>
  )
}

export function Torus({ r, tube, p = [0, 0, 0], rot = [Math.PI / 2, 0, 0], shadow = true, ...m }: ShapeProps & { r: number; tube: number }) {
  const g = geo(`to${k(r)},${k(tube)}`, () => new THREE.TorusGeometry(r, tube, 10, 32))
  return (
    <mesh geometry={g} position={p} rotation={rot} castShadow={shadow}>
      <Mat {...m} />
    </mesh>
  )
}

/** A pane of glass: sky blue by day, warm light at night. */
export function Win({ s, p, rot }: { s: V3; p: V3; rot?: V3 }) {
  return <B s={s} p={p} rot={rot} r={0} c="#6b9cc4" glow="#ffd38a" rough={0.12} metal={0.35} shadow={false} />
}

/**
 * A building mass with windows on every side. Floors and bays follow its size, so a
 * taller block simply gets more floors. `roof` colours the top; `cap` adds a parapet.
 */
export function Block({
  s,
  p = [0, 0, 0],
  ry = 0,
  wall,
  style = 'grid',
  roof,
  cap = true,
  floor = 0.72,
  bay = 0.6,
}: {
  s: V3
  p?: V3
  ry?: number
  wall: string
  style?: FacadeStyle
  roof?: string
  cap?: boolean
  floor?: number
  bay?: number
}) {
  const { condition, night } = useLook()
  const [w, h, d] = s
  const floors = Math.max(1, Math.round(h / floor))
  const top = roof ?? shade(wall, -0.18)
  const materials = useMemo(() => {
    const fz = facadeMaterial(wall, style, condition, night, Math.max(1, Math.round(w / bay)), floors)
    const fx = facadeMaterial(wall, style, condition, night, Math.max(1, Math.round(d / bay)), floors)
    const t = material({ c: top, rough: 0.9 }, condition, night)
    return [fx, fx, t, t, fz, fz]
  }, [wall, style, condition, night, w, d, floors, bay, top])
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh geometry={boxGeo(w, h, d)} material={materials} position={[0, h / 2, 0]} castShadow receiveShadow />
      {cap && <B s={[w + 0.1, 0.12, d + 0.1]} p={[0, h, 0]} c={top} r={0.04} />}
    </group>
  )
}

/* ---------- motion ---------- */

/** A flag on a pole that waves a little. */
export function Flag({ p, c, h = 1.6 }: { p: V3; c: string; h?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current && !reducedMotion) ref.current.rotation.y = Math.sin(clock.elapsedTime * 2.2 + p[0] * 3 + p[2]) * 0.3
  })
  return (
    <group position={p}>
      <Cy r={0.03} h={h} seg={8} c="#e4e4de" metal={0.5} rough={0.3} />
      <Sp r={0.05} p={[0, h + 0.03, 0]} c="#f0c64a" metal={0.6} rough={0.3} />
      <group ref={ref} position={[0, h - 0.2, 0]}>
        <B s={[0.62, 0.36, 0.025]} p={[0.32, -0.18, 0]} c={c} r={0.008} />
      </group>
    </group>
  )
}

const CONFETTI = ['#ff3d7f', '#ffd166', '#25d6c8', '#6a5cff', '#ff8a3d', '#7bd45a']
const N_CONFETTI = 36

/** A burst of confetti, fired each time `burst` goes up. */
function Confetti({ burst }: { burst: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const start = useRef(-1)
  const parts = useMemo(
    () =>
      Array.from({ length: N_CONFETTI }, () => ({
        v: new THREE.Vector3((Math.random() - 0.5) * 5, 5 + Math.random() * 4, (Math.random() - 0.5) * 5),
        spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
      })),
    [],
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < N_CONFETTI; i++) m.setColorAt(i, new THREE.Color(CONFETTI[i % CONFETTI.length]))
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [])
  useEffect(() => {
    if (burst > 0 && !reducedMotion) start.current = -2 // start on the next frame
  }, [burst])
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m || start.current === -1) return
    if (start.current === -2) start.current = clock.elapsedTime
    const t = clock.elapsedTime - start.current
    if (t > 1.8) {
      m.visible = false
      start.current = -1
      return
    }
    m.visible = true
    parts.forEach((pt, i) => {
      dummy.position.set(pt.v.x * t, 2.5 + pt.v.y * t - 6 * t * t, pt.v.z * t)
      dummy.rotation.set(pt.spin.x * t, pt.spin.y * t, pt.spin.z * t)
      dummy.scale.setScalar(t > 1.4 ? (1.8 - t) / 0.4 : 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[boxGeo(0.12, 0.02, 0.07), undefined, N_CONFETTI]} visible={false} frustumCulled={false}>
      <meshStandardMaterial roughness={0.6} emissive="#ffffff" emissiveIntensity={0.15} />
    </instancedMesh>
  )
}

/** Plays a short "pop" when `level` changes, with confetti when it goes up. */
export function Pop({ level, children }: { level: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const state = useRef({ level, t: 1 })
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    const s = state.current
    if (s.level !== level) {
      if (level > s.level) setBurst((b) => b + 1)
      s.level = level
      s.t = reducedMotion ? 1 : 0
    }
  }, [level])
  useFrame((_, dt) => {
    const s = state.current
    if (!ref.current) return
    if (s.t < 1) s.t = Math.min(1, s.t + dt * 2.6)
    // ease-out-back: overshoots slightly, then settles
    const x = s.t - 1
    const e = 1 + 2.2 * x * x * x + 1.2 * x * x
    ref.current.scale.setScalar(0.72 + 0.28 * e)
  })
  return (
    <>
      <group ref={ref}>{children}</group>
      <Confetti burst={burst} />
    </>
  )
}

/** Small deterministic random generator so trees and people stay put between renders. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
