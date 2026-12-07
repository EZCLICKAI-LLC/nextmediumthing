// Street furniture and small things that make a place look lived in.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B, Co, Cy, Sp, geo, reducedMotion, useLook, type V3 } from './kit.tsx'
import { glowTexture } from './facade.ts'

export const LEAF = ['#5fb85a', '#4aa556', '#7cc95f', '#3f9256', '#93d468']
const TRUNK = '#7a5a3c'

export type TreeKind = 'round' | 'pine' | 'tall' | 'blossom'

export function Tree({ p, kind = 'round', s = 1, c }: { p: V3; kind?: TreeKind; s?: number; c?: string }) {
  return (
    <group position={p} scale={s}>
      {kind === 'pine' ? (
        <>
          <Cy r={[0.07, 0.1]} h={0.45} seg={6} c={TRUNK} />
          <Co r={0.72} h={1.1} seg={7} p={[0, 0.3, 0]} c={c ?? '#2f8a57'} />
          <Co r={0.54} h={0.95} seg={7} p={[0, 0.85, 0]} c={c ?? '#2f8a57'} />
          <Co r={0.34} h={0.75} seg={7} p={[0, 1.4, 0]} c={c ?? '#2f8a57'} />
        </>
      ) : kind === 'tall' ? (
        <>
          <Cy r={[0.06, 0.09]} h={0.6} seg={6} c={TRUNK} />
          <Sp r={0.5} low p={[0, 1.45, 0]} scale={[0.85, 1.75, 0.85]} c={c ?? '#58a95a'} />
        </>
      ) : (
        <>
          <Cy r={[0.07, 0.11]} h={0.75} seg={6} c={TRUNK} />
          <Sp r={0.62} low p={[0, 1.2, 0]} c={c ?? (kind === 'blossom' ? '#f6a6c8' : '#5fb85a')} />
          <Sp r={0.42} low p={[0.28, 1.5, 0.12]} c={c ?? (kind === 'blossom' ? '#fbc3da' : '#76c25e')} />
        </>
      )}
    </group>
  )
}

export function Bush({ p, s = 1, c = '#4f9d4f' }: { p: V3; s?: number; c?: string }) {
  return (
    <group position={p} scale={s}>
      <Sp r={0.32} low p={[0, 0.22, 0]} c={c} />
      <Sp r={0.22} low p={[0.24, 0.16, 0.08]} c={c} />
    </group>
  )
}

/** A soft pool of lamplight on the ground. Only drawn at night. */
export function LightPool({ p, r = 1.5, c = '#ffc977', strength = 0.55 }: { p: V3; r?: number; c?: string; strength?: number }) {
  const { night } = useLook()
  if (!night) return null
  return (
    <mesh position={[p[0], p[1] + 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial map={glowTexture()} color={c} transparent opacity={strength} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

export function Lamp({ p, h = 2.0, ry = 0 }: { p: V3; h?: number; ry?: number }) {
  return (
    <group position={p}>
      <group rotation={[0, ry, 0]}>
        <Cy r={[0.035, 0.05]} h={h} seg={8} c="#2f3538" metal={0.4} rough={0.4} />
        <B s={[0.42, 0.05, 0.06]} p={[0.18, h - 0.02, 0]} c="#2f3538" r={0.02} />
        <B s={[0.24, 0.08, 0.16]} p={[0.34, h - 0.1, 0]} c="#fff6dc" glow="#ffd98f" r={0.03} />
      </group>
      <LightPool p={[Math.cos(-ry) * 0.34, 0, Math.sin(-ry) * 0.34]} r={1.5} />
    </group>
  )
}

export function Bench({ p, ry = 0, c = '#b5774a' }: { p: V3; ry?: number; c?: string }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B s={[0.9, 0.05, 0.32]} p={[0, 0.26, 0]} c={c} r={0.02} />
      <B s={[0.9, 0.24, 0.05]} p={[0, 0.3, -0.15]} c={c} r={0.02} />
      <B s={[0.05, 0.26, 0.3]} p={[-0.38, 0, 0]} c="#30363a" r={0.01} />
      <B s={[0.05, 0.26, 0.3]} p={[0.38, 0, 0]} c="#30363a" r={0.01} />
    </group>
  )
}

const FLOWERS = ['#ff6b8b', '#ffd166', '#ff9f43', '#c77dff', '#ffffff']
export function Planter({ p, s = [1.2, 0.5], c = '#e2dccf', seed = 1 }: { p: V3; s?: [number, number]; c?: string; seed?: number }) {
  const [w, d] = s
  const blooms = useMemo(() => {
    const out: { x: number; z: number; c: string }[] = []
    let a = seed
    const n = Math.max(3, Math.round(w * d * 10))
    for (let i = 0; i < n; i++) {
      a = (a * 9301 + 49297) % 233280
      const r1 = a / 233280
      a = (a * 9301 + 49297) % 233280
      const r2 = a / 233280
      out.push({ x: (r1 - 0.5) * (w - 0.2), z: (r2 - 0.5) * (d - 0.15), c: FLOWERS[i % FLOWERS.length] })
    }
    return out
  }, [w, d, seed])
  return (
    <group position={p}>
      <B s={[w, 0.3, d]} c={c} r={0.04} />
      <B s={[w - 0.08, 0.04, d - 0.08]} p={[0, 0.28, 0]} c="#5b9a4a" r={0.01} />
      {blooms.map((b, i) => (
        <Sp key={i} r={0.07} low p={[b.x, 0.36, b.z]} c={b.c} shadow={false} />
      ))}
    </group>
  )
}

export function Car({ p, ry = 0, c = '#e04f3f' }: { p: V3; ry?: number; c?: string }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B s={[1.15, 0.3, 0.58]} p={[0, 0.12, 0]} c={c} r={0.1} rough={0.35} metal={0.2} />
      <B s={[0.64, 0.24, 0.52]} p={[-0.06, 0.38, 0]} c="#2c4258" r={0.08} rough={0.15} metal={0.4} />
      {[-0.36, 0.36].flatMap((x) =>
        [-0.27, 0.27].map((z) => <Cy key={`${x}${z}`} r={0.12} h={0.1} seg={12} p={[x, 0.12, z - 0.05]} rot={[Math.PI / 2, 0, 0]} c="#1f2226" />),
      )}
      <B s={[0.04, 0.07, 0.12]} p={[0.57, 0.24, 0.17]} c="#fff7da" glow="#fff3c4" r={0.01} shadow={false} />
      <B s={[0.04, 0.07, 0.12]} p={[0.57, 0.24, -0.17]} c="#fff7da" glow="#fff3c4" r={0.01} shadow={false} />
      <B s={[0.04, 0.06, 0.1]} p={[-0.57, 0.24, 0.18]} c="#c8312a" glow="#ff3a2a" r={0.01} shadow={false} />
      <B s={[0.04, 0.06, 0.1]} p={[-0.57, 0.24, -0.18]} c="#c8312a" glow="#ff3a2a" r={0.01} shadow={false} />
    </group>
  )
}

export function Van({ p, ry = 0, c = '#f4f2ea', stripe = '#2d5fa8' }: { p: V3; ry?: number; c?: string; stripe?: string }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B s={[1.0, 0.62, 0.62]} p={[-0.12, 0.12, 0]} c={c} r={0.08} rough={0.4} />
      <B s={[0.42, 0.42, 0.6]} p={[0.55, 0.12, 0]} c={c} r={0.08} rough={0.4} />
      <B s={[0.06, 0.2, 0.52]} p={[0.75, 0.32, 0]} c="#2c4258" r={0.02} rough={0.15} metal={0.4} />
      <B s={[1.02, 0.1, 0.64]} p={[-0.12, 0.3, 0]} c={stripe} r={0.02} />
      {[-0.4, 0.5].flatMap((x) =>
        [-0.28, 0.28].map((z) => <Cy key={`${x}${z}`} r={0.13} h={0.1} seg={12} p={[x, 0.13, z - 0.05]} rot={[Math.PI / 2, 0, 0]} c="#1f2226" />),
      )}
      <B s={[0.04, 0.07, 0.12]} p={[0.77, 0.22, 0.18]} c="#fff7da" glow="#fff3c4" r={0.01} shadow={false} />
    </group>
  )
}

/** A striped awning sloping out from a wall. */
export function Awning({ w, p, c, c2 = '#ffffff', depth = 0.7 }: { w: number; p: V3; c: string; c2?: string; depth?: number }) {
  const n = Math.max(3, Math.round(w / 0.28))
  const sw = w / n
  return (
    <group position={p}>
      <group rotation={[0.38, 0, 0]}>
        {Array.from({ length: n }, (_, i) => (
          <B key={i} s={[sw, 0.04, depth]} p={[-w / 2 + sw * (i + 0.5), 0, depth / 2]} c={i % 2 ? c2 : c} r={0} />
        ))}
      </group>
      {/* scalloped front edge */}
      {Array.from({ length: n }, (_, i) => (
        <B key={i} s={[sw * 0.96, 0.14, 0.03]} p={[-w / 2 + sw * (i + 0.5), -0.4 * depth * 0.6 - 0.06, Math.cos(0.38) * depth]} c={i % 2 ? c2 : c} r={0.01} />
      ))}
    </group>
  )
}

export function AC({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <B s={[0.42, 0.26, 0.36]} c="#d9dcdf" r={0.03} rough={0.5} metal={0.2} />
      <Cy r={0.12} h={0.02} p={[0, 0.26, 0]} c="#5a6066" />
    </group>
  )
}

export function Solar({ p, w = 1, d = 0.6 }: { p: V3; w?: number; d?: number }) {
  return (
    <group position={p}>
      <B s={[0.05, 0.18, 0.05]} p={[0, 0, 0]} c="#8a9096" r={0.01} />
      <B s={[w, 0.04, d]} p={[0, 0.16, 0]} rot={[-0.4, 0, 0]} c="#1e3a6e" rough={0.2} metal={0.5} r={0.01} />
    </group>
  )
}

export function Crate({ p, s = 0.42, c = '#c39463' }: { p: V3; s?: number; c?: string }) {
  return <B s={[s, s * 0.85, s]} p={p} c={c} r={0.03} />
}

export function Keg({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Cy r={[0.2, 0.2]} h={0.44} seg={12} c="#8a5a33" />
      <Cy r={0.205} h={0.04} seg={12} p={[0, 0.08, 0]} c="#3b3f44" metal={0.5} />
      <Cy r={0.205} h={0.04} seg={12} p={[0, 0.34, 0]} c="#3b3f44" metal={0.5} />
    </group>
  )
}

export function Umbrella({ p, c, c2 = '#ffffff' }: { p: V3; c: string; c2?: string }) {
  return (
    <group position={p}>
      <Cy r={0.26} h={0.04} seg={12} p={[0, 0.42, 0]} c="#f4f1e8" />
      <Cy r={0.03} h={0.42} seg={6} c="#4a4f55" />
      <Cy r={0.02} h={0.75} seg={6} p={[0, 0.42, 0]} c="#d8d8d2" />
      <Co r={0.62} h={0.28} seg={8} p={[0, 1.05, 0]} c={c} flat />
      <Co r={0.3} h={0.14} seg={8} p={[0, 1.19, 0]} c={c2} flat />
    </group>
  )
}

const BULBS = ['#ffd166', '#ff6b8b', '#7ee0ff', '#c3f08a']
/** Party lights hanging between two points. */
export function StringLights({ a, b, n = 9, sag = 0.28 }: { a: V3; b: V3; n?: number; sag?: number }) {
  const pts = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / (n + 1)
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as V3
      }),
    [a, b, n, sag],
  )
  return (
    <>
      {pts.map((q, i) => (
        <Sp key={i} r={0.05} p={q} c="#fff6dc" emit={BULBS[i % BULBS.length]} shadow={false} />
      ))}
    </>
  )
}

/** Puffs of chimney smoke drifting up. */
export function Smoke({ p }: { p: V3 }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const g = geo('smoke', () => new THREE.IcosahedronGeometry(0.16, 1))
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#eceae6', roughness: 1, transparent: true, opacity: 0.75, flatShading: true }), [])
  useFrame(({ clock }) => {
    refs.current.forEach((mesh, i) => {
      if (!mesh) return
      const t = reducedMotion ? i / 4 : (clock.elapsedTime * 0.35 + i / 4) % 1
      mesh.position.set(Math.sin(t * 3 + i) * 0.12 + t * 0.4, t * 1.6, Math.cos(t * 2 + i) * 0.08)
      mesh.scale.setScalar(0.5 + t * 1.6 * (t < 0.8 ? 1 : (1 - t) / 0.2))
    })
  })
  return (
    <group position={p}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} ref={(x) => void (refs.current[i] = x)} geometry={g} material={m} />
      ))}
    </group>
  )
}

/** A video wall that cycles through colours. */
export function Screen({ w, h, p, rot }: { w: number; h: number; p: V3; rot?: V3 }) {
  const { condition } = useLook()
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), [])
  const colors = useMemo(() => ['#25f4ee', '#fe2c55', '#ffd166', '#6a5cff'].map((c) => new THREE.Color(c)), [])
  useFrame(({ clock }) => {
    if (condition === 'neglected') {
      mat.color.set('#1b1d22')
      return
    }
    const t = reducedMotion ? 0 : clock.elapsedTime * 0.35
    const i = Math.floor(t) % colors.length
    const f = t - Math.floor(t)
    mat.color.copy(colors[i]).lerp(colors[(i + 1) % colors.length], THREE.MathUtils.smoothstep(f, 0.7, 1)).multiplyScalar(1.6)
  })
  return (
    <group position={p} rotation={rot}>
      <B s={[w + 0.12, h + 0.12, 0.08]} p={[0, -0.06, -0.04]} c="#15171c" r={0.03} />
      <mesh position={[0, h / 2 - 0.06, 0.005]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  )
}

/** A spinning searchlight beam. */
export function Searchlight({ p, phase = 0 }: { p: V3; phase?: number }) {
  const ref = useRef<THREE.Group>(null)
  const { condition, night } = useLook()
  useFrame(({ clock }) => {
    if (ref.current && !reducedMotion) {
      ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.6 + phase) * 0.45
      ref.current.rotation.x = Math.cos(clock.elapsedTime * 0.45 + phase) * 0.3
    }
  })
  return (
    <group position={p}>
      <Cy r={[0.14, 0.2]} h={0.22} c="#4a505a" metal={0.5} rough={0.4} />
      <group ref={ref} position={[0, 0.22, 0]}>
        <Cy r={[0.16, 0.12]} h={0.2} c="#5b6270" metal={0.5} rough={0.4} />
        {condition !== 'neglected' && (
          <mesh position={[0, 4, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.6, 8, 16, 1, true]} />
            <meshBasicMaterial color="#fff6c9" transparent opacity={night ? 0.09 : 0.04} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </group>
  )
}
