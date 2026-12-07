// The island the city sits on, and everything around it: sky, sea, sun, clouds and birds.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, Stars } from '@react-three/drei'
import * as THREE from 'three'
import { B, Cy, geo, reducedMotion, rng } from './kit.tsx'
import type { CityLayout } from './layout.ts'

export const SKY = {
  day: { zenith: '#5fa8e0', horizon: '#d9eef6', fog: '#cfe7f1' },
  night: { zenith: '#050916', horizon: '#1a2650', fog: '#121b39' },
}
const BEACH = 2.6

/* ---------- sky ---------- */

const skyVert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`
const skyFrag = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform float uSun;
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(h, 0.55));
  float s = max(dot(normalize(vDir), uSunDir), 0.0);
  col += uSun * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.18) * vec3(1.0, 0.92, 0.75);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const SUN_DIR = new THREE.Vector3(0.55, 0.62, 0.42).normalize()

function Sky({ night }: { night: boolean }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uSunDir: { value: SUN_DIR },
          uSun: { value: 1 },
        },
      }),
    [],
  )
  const s = night ? SKY.night : SKY.day
  mat.uniforms.uZenith.value.set(s.zenith)
  mat.uniforms.uHorizon.value.set(s.horizon)
  mat.uniforms.uSun.value = night ? 0 : 1
  return <mesh geometry={geo('skydome', () => new THREE.SphereGeometry(500, 32, 16))} material={mat} renderOrder={-10} frustumCulled={false} />
}

/* ---------- sea ---------- */

const waterVert = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec3 vWorld;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`
const waterFrag = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
uniform float uShore;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uFoam;
uniform float uNight;
varying vec3 vWorld;
float wave(vec2 p, float t) {
  return sin(p.x * 0.45 + t * 0.9) * 0.5 + sin(p.y * 0.38 - t * 0.7) * 0.5 + sin((p.x + p.y) * 0.9 + t * 1.4) * 0.25;
}
void main() {
  float d = length(vWorld.xz) - uShore;
  float t = uTime;
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 26.0, d));
  float band = sin(d * 1.7 - t * 1.6) * 0.5 + 0.5;
  float foam = smoothstep(0.82, 1.0, band) * (1.0 - smoothstep(0.0, 4.5, d));
  foam += 1.0 - smoothstep(0.0, 0.55, d);
  col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.85);
  float w = wave(vWorld.xz, t);
  float glint = smoothstep(1.05, 1.22, w) * (1.0 - uNight * 0.6);
  col += glint * 0.22;
  col *= 0.93 + w * 0.04;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

function Sea({ shore, night }: { shore: number; night: boolean }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: waterVert,
        fragmentShader: waterFrag,
        fog: true,
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          {
            uTime: { value: 0 },
            uShore: { value: shore },
            uShallow: { value: new THREE.Color() },
            uDeep: { value: new THREE.Color() },
            uFoam: { value: new THREE.Color() },
            uNight: { value: 0 },
          },
        ]),
      }),
    [shore],
  )
  mat.uniforms.uShallow.value.set(night ? '#1d5c74' : '#4fd2d6')
  mat.uniforms.uDeep.value.set(night ? '#0a1d38' : '#1f78b8')
  mat.uniforms.uFoam.value.set(night ? '#7aa0b8' : '#f4fbfb')
  mat.uniforms.uNight.value = night ? 1 : 0
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime
  })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]} material={mat}>
      <circleGeometry args={[480, 96]} />
    </mesh>
  )
}

/* ---------- island ---------- */

let grass: THREE.CanvasTexture | null = null
function grassTexture() {
  if (grass) return grass
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#6a9f55'
  ctx.fillRect(0, 0, 256, 256)
  const rand = rng(3)
  const shades = ['#73a85c', '#639a50', '#7aae61', '#5d914b', '#82b367']
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = shades[i % shades.length]
    const x = rand() * 256
    const y = rand() * 256
    const r = 1 + rand() * 3.5
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 0.7, rand() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  grass = new THREE.CanvasTexture(c)
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping
  grass.repeat.set(16, 16)
  grass.colorSpace = THREE.SRGBColorSpace
  grass.anisotropy = 8
  return grass
}

function Island({ r }: { r: number }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[r, 96]} />
        <meshStandardMaterial map={grassTexture()} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.36, 0]} receiveShadow>
        <cylinderGeometry args={[r + 0.05, r + BEACH + 1.4, 0.72, 96, 1, true]} />
        <meshStandardMaterial color="#ecd9a8" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
        <ringGeometry args={[r - 0.1, r + 0.08, 96]} />
        <meshStandardMaterial color="#e3cf98" roughness={1} />
      </mesh>
    </group>
  )
}

/* ---------- weather and wildlife ---------- */

function Clouds({ spread, night }: { spread: number; night: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const clouds = useMemo(() => {
    const rand = rng(12)
    return Array.from({ length: 11 }, () => ({
      x: (rand() - 0.5) * spread * 2.6,
      y: 78 + rand() * 18,
      z: (rand() - 0.5) * spread * 2.6,
      s: 4 + rand() * 5,
      puffs: Array.from({ length: 4 + Math.floor(rand() * 3) }, (_, k) => [(k - 2) * 0.85 + rand() * 0.3, rand() * 0.4, (rand() - 0.5) * 0.8, 0.6 + rand() * 0.55] as const),
    }))
  }, [spread])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true, emissive: '#dfe9f5', emissiveIntensity: 0.25 }), [])
  mat.color.set(night ? '#3a4566' : '#ffffff')
  mat.emissiveIntensity = night ? 0.02 : 0.25
  const g = geo('cloudpuff', () => new THREE.IcosahedronGeometry(1, 1))
  useFrame((_, dt) => {
    if (!ref.current || reducedMotion) return
    ref.current.children.forEach((c) => {
      c.position.x += dt * 0.6
      if (c.position.x > spread * 1.4) c.position.x = -spread * 1.4
    })
  })
  return (
    <group ref={ref}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.55, c.s * 0.8]}>
          {c.puffs.map(([x, y, z, r], k) => (
            <mesh key={k} geometry={g} material={mat} position={[x, y, z]} scale={r} />
          ))}
        </group>
      ))}
    </group>
  )
}

function Birds({ r }: { r: number }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const birds = useMemo(() => {
    const rand = rng(77)
    return Array.from({ length: 7 }, () => ({ r: r * (0.4 + rand() * 0.5), y: 12 + rand() * 6, speed: 0.12 + rand() * 0.08, phase: rand() * 6.28 }))
  }, [r])
  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime
    birds.forEach((b, i) => {
      const g = refs.current[i]
      if (!g) return
      const a = b.phase + t * b.speed
      g.position.set(Math.cos(a) * b.r, b.y + Math.sin(t * 0.8 + i) * 0.6, Math.sin(a) * b.r)
      g.rotation.y = -a
      const flap = Math.sin(t * 9 + i) * 0.5
      ;(g.children[0] as THREE.Object3D).rotation.x = flap
      ;(g.children[1] as THREE.Object3D).rotation.x = -flap
    })
  })
  return (
    <>
      {birds.map((_, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <group>
            <B s={[0.12, 0.03, 0.45]} p={[0, 0, 0.22]} c="#2d3238" r={0} shadow={false} />
          </group>
          <group>
            <B s={[0.12, 0.03, 0.45]} p={[0, 0, -0.22]} c="#2d3238" r={0} shadow={false} />
          </group>
        </group>
      ))}
    </>
  )
}

const sail = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.32, -0.7)
  s.lineTo(0.55, -0.7)
  s.lineTo(-0.32, 0.75)
  s.closePath()
  return s
})()

function Boat({ c }: { c: string }) {
  return (
    <group>
      <B s={[1.7, 0.35, 0.62]} p={[0, -0.12, 0]} c={c} r={0.14} />
      <B s={[1.5, 0.05, 0.5]} p={[0, 0.2, 0]} c="#c9a36d" r={0.02} />
      <Cy r={0.03} h={1.6} seg={6} p={[0.1, 0.2, 0]} c="#e4e4de" />
      <mesh position={[0.45, 1.0, 0]} castShadow>
        <shapeGeometry args={[sail]} />
        <meshStandardMaterial color="#fbfaf5" side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function Boats({ shore }: { shore: number }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const boats = useMemo(() => {
    const rand = rng(5)
    return Array.from({ length: 4 }, (_, i) => ({ r: shore + 7 + rand() * 10, speed: (0.02 + rand() * 0.015) * (i % 2 ? 1 : -1), phase: rand() * 6.28, c: ['#e04f3f', '#2f6fdb', '#f3c623', '#f4f2ea'][i] }))
  }, [shore])
  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime
    boats.forEach((b, i) => {
      const g = refs.current[i]
      if (!g) return
      const a = b.phase + t * b.speed
      g.position.set(Math.cos(a) * b.r, -0.2 + Math.sin(t * 1.3 + i) * 0.05, Math.sin(a) * b.r)
      g.rotation.set(Math.sin(t * 1.1 + i) * 0.05, -a + (b.speed > 0 ? -Math.PI / 2 : Math.PI / 2), 0)
    })
  })
  return (
    <>
      {boats.map((b, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <Boat c={b.c} />
        </group>
      ))}
    </>
  )
}

/* ---------- light ---------- */

function Lights({ reach, night, hq }: { reach: number; night: boolean; hq: boolean }) {
  const sun = SUN_DIR.clone().multiplyScalar(90)
  return (
    <>
      <hemisphereLight args={night ? ['#41548c', '#121722', 0.55] : ['#dcebff', '#8a9f72', 0.7]} />
      <directionalLight
        position={night ? [-40, 70, -30] : [sun.x, sun.y, sun.z]}
        intensity={night ? 0.55 : 2.4}
        color={night ? '#a9bfff' : '#fff1d6'}
        castShadow
        shadow-mapSize={hq ? [4096, 4096] : [2048, 2048]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={10}
        shadow-camera-far={220}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-radius={hq ? 3 : 1}
      />
      <Environment resolution={128} frames={1} environmentIntensity={night ? 0.25 : 0.5}>
        <color attach="background" args={[night ? '#0c1226' : '#bcd9ec']} />
        <Lightformer form="rect" intensity={night ? 0.6 : 3} color={night ? '#8fa6ff' : '#ffffff'} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[30, 30, 1]} />
        <Lightformer form="rect" intensity={night ? 0.2 : 1.4} color="#ffe6c4" position={[20, 4, 10]} rotation={[0, -Math.PI / 2, 0]} scale={[20, 6, 1]} />
        <Lightformer form="rect" intensity={night ? 0.2 : 1} color="#cfe8ff" position={[-20, 4, -10]} rotation={[0, Math.PI / 2, 0]} scale={[20, 6, 1]} />
        <Lightformer form="circle" intensity={night ? 0 : 6} color="#fff3dc" position={[30, 30, 22]} scale={6} />
      </Environment>
    </>
  )
}

/** Sky, sea, island, light and weather. */
export function World({ layout, tier, night, hq }: { layout: CityLayout; tier: number; night: boolean; hq: boolean }) {
  const shore = layout.island + BEACH
  const fog = night ? SKY.night.fog : SKY.day.fog
  return (
    <>
      <fog attach="fog" args={[fog, shore * 1.6, shore * 4.2]} />
      <Sky night={night} />
      <Lights reach={layout.island} night={night} hq={hq} />
      {night && (
        <>
          <Stars radius={260} depth={60} count={2500} factor={7} saturation={0} fade speed={0.4} />
          <mesh position={[-120, 110, -200]}>
            <sphereGeometry args={[9, 32, 16]} />
            <meshBasicMaterial color={[2.2, 2.1, 1.8]} toneMapped={false} fog={false} />
          </mesh>
        </>
      )}
      <Island r={layout.island} />
      <Sea shore={shore} night={night} />
      <Clouds spread={shore} night={night} />
      {tier >= 2 && !night && <Birds r={layout.ring} />}
      {tier >= 3 && <Boats shore={shore} />}
    </>
  )
}
