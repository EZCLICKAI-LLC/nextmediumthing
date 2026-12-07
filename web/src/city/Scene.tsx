import { useEffect, useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { CameraControls } from '@react-three/drei'
import { Bloom, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import type { CityState } from '../../../shared/city.ts'
import type { PlatformId } from '../../../shared/platforms.ts'
import { Cy, LookContext, Pop } from './kit.tsx'
import { DISTRICT_D, LOT_SPOTS, PLAZA_R, SLAB, cityLayout, toWorld, type CityLayout } from './layout.ts'
import { District } from './District.tsx'
import { SignBoard } from './SignBoard.tsx'
import { Campfire, TownHall } from './buildings/townhall.tsx'
import { World } from './World.tsx'
import { Streets } from './Streets.tsx'
import { Nature } from './Nature.tsx'
import { Life } from './Life.tsx'

export type Selection = { kind: 'townhall' } | { kind: 'building'; districtId: number; platform: PlatformId } | null

interface Props {
  city: CityState
  night: boolean
  selection: Selection
  onSelect: (s: Selection) => void
  /** High: soft shadows, ambient occlusion, glow and colour grading. Low: plain, for slower machines. */
  quality: 'high' | 'low'
  /** Changes whenever the camera should return to the overview. */
  resetKey: number
}

type Pose = [number, number, number, number, number, number]

function overview(layout: CityLayout, n: number): Pose {
  // Frame the built-up area: with one district that is the plaza plus its street, off to one side.
  const cz = n === 1 ? layout.R / 2 : 0
  const radius = n === 0 ? PLAZA_R + 6 : n === 1 ? (layout.R + DISTRICT_D / 2 + PLAZA_R) / 2 + 2 : layout.R + DISTRICT_D / 2 + 3
  const dist = radius * 2.75
  const az = 0.62
  const polar = 0.92
  return [dist * Math.sin(polar) * Math.sin(az), dist * Math.cos(polar), cz + dist * Math.sin(polar) * Math.cos(az), 0, 0, cz]
}

function poseFor(sel: Selection, city: CityState, layout: CityLayout): Pose | null {
  if (!sel) return null
  if (sel.kind === 'townhall') return [7, 13, 21, 0, 2, 0]
  const i = city.districts.findIndex((d) => d.id === sel.districtId)
  const b = city.districts[i]?.buildings.findIndex((x) => x.platform === sel.platform) ?? -1
  if (i < 0 || b < 0) return null
  const d = layout.districts[i]
  const lot = LOT_SPOTS[b]
  const side = Math.sign(lot.x)
  const [tx, tz] = toWorld(d, lot.x, lot.z)
  // stand across the street at a three-quarter angle, on the side away from the lot's sign
  const [cx, cz] = toWorld(d, lot.x - side * 16, lot.z - side * 6.5)
  return [cx, 9, cz, tx, 1.5, tz]
}

function Camera({ city, layout, selection, resetKey }: { city: CityState; layout: CityLayout; selection: Selection; resetKey: number }) {
  const ref = useRef<CameraControls>(null)
  const n = city.districts.length
  const home = useMemo(() => overview(layout, n), [layout, n])
  const first = useRef(true)
  const target = poseFor(selection, city, layout)
  const key = target ? target.map((v) => v.toFixed(2)).join(',') : 'home'
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const pose = target ?? home
    void c.setLookAt(...pose, !first.current)
    // keep the subject clear of the info panel on the right
    void c.setFocalOffset(target ? 3.4 : 0, 0, 0, !first.current)
    first.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, home, resetKey])
  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={6}
      maxDistance={Math.hypot(home[0] - home[3], home[1], home[2] - home[5]) * 1.8}
      maxPolarAngle={1.42}
      smoothTime={0.55}
      draggingSmoothTime={0.12}
      dollyToCursor
    />
  )
}

function Effects({ night }: { night: boolean }) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={1.6} intensity={2.2} distanceFalloff={1} halfRes quality="medium" color="#1b2430" />
      <Bloom mipmapBlur luminanceThreshold={night ? 0.55 : 1.0} luminanceSmoothing={0.2} intensity={night ? 1.15 : 0.55} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <HueSaturation saturation={0.04} />
      <Vignette offset={0.32} darkness={0.42} />
      <SMAA />
    </EffectComposer>
  )
}

export function CityScene({ city, night, selection, onSelect, quality, resetKey }: Props) {
  const n = city.districts.length
  const layout = useMemo(() => cityLayout(n), [n])
  const tier = city.townHall.tier
  const hq = quality === 'high'
  const start = overview(layout, n)
  const hallSelected = selection?.kind === 'townhall'

  return (
    <Canvas
      key={quality}
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={hq ? [1, 2] : 1}
      gl={{ antialias: !hq, toneMapping: hq ? THREE.NoToneMapping : THREE.NeutralToneMapping, powerPreference: 'high-performance' }}
      camera={{ fov: 32, position: [start[0], start[1], start[2]], near: 0.5, far: 1200 }}
      onPointerMissed={() => onSelect(null)}
    >
      <LookContext.Provider value={{ condition: 'steady', night }}>
        <World layout={layout} tier={tier} night={night} hq={hq} />
        <Streets layout={layout} tier={tier} />
        <Nature layout={layout} tier={tier} />
        <Life layout={layout} tier={tier} />

        {/* town hall */}
        <group
          position={[0, SLAB, 0]}
          onClick={(e) => (e.stopPropagation(), onSelect({ kind: 'townhall' }))}
          onPointerOver={(e) => (e.stopPropagation(), (document.body.style.cursor = 'pointer'))}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <Pop level={city.townHall.level}>
            <TownHall lv={city.townHall.level} />
          </Pop>
          {tier === 0 && <Campfire p={[3.9, 0, 3.4]} />}
          <Cy r={0.05} h={1.9} seg={8} p={[-4.2, 0, 4.3]} c="#5d646b" metal={0.4} rough={0.4} />
          <SignBoard position={[-4.2, 2.35, 4.3]} height={0.85} text="Town hall" badge={String(city.townHall.level)} variant={hallSelected ? 'selected' : 'blade'} />
        </group>

        {city.districts.map((d, i) => (
          <District
            key={d.id}
            district={d}
            spot={layout.districts[i]}
            tier={tier}
            selected={selection?.kind === 'building' && selection.districtId === d.id ? selection.platform : null}
            onSelect={(platform) => onSelect({ kind: 'building', districtId: d.id, platform })}
          />
        ))}
      </LookContext.Provider>

      <Camera city={city} layout={layout} selection={selection} resetKey={resetKey} />
      {hq && <Effects night={night} />}
    </Canvas>
  )
}
