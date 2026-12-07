import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { B, Block, Cy, Sp, Torus, Win, reducedMotion, type V3 } from '../kit.tsx'
import { gradientTexture } from '../facade.ts'
import { Bush, Tree } from '../props.tsx'

const WHITE = '#f6f4f8'

/** A white gallery cube crowned with the warm-to-violet gradient band. */
function Cube({ s, p = [0, 0, 0], ry = 0, glassFront = true }: { s: V3; p?: V3; ry?: number; glassFront?: boolean }) {
  const [w, h, d] = s
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B s={s} c={WHITE} r={0.08} rough={0.55} />
      <B s={[w + 0.06, 0.2, d + 0.06]} p={[0, h - 0.02, 0]} map={gradientTexture()} c="#ffffff" r={0.05} rough={0.4} />
      {glassFront && (
        <>
          <Win s={[w * 0.66, h * 0.58, 0.04]} p={[w * 0.08, 0.1, d / 2 + 0.01]} />
          <B s={[w * 0.66 + 0.08, 0.05, 0.08]} p={[w * 0.08, 0.1 + h * 0.58, d / 2 + 0.02]} c="#2b2f36" r={0.01} shadow={false} />
        </>
      )}
    </group>
  )
}

function Halo({ y }: { y: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (ref.current && !reducedMotion) ref.current.rotation.y += dt * 0.5
  })
  return (
    <group ref={ref} position={[0, y, 0]}>
      <Torus r={0.7} tube={0.1} rot={[Math.PI / 2 - 0.25, 0, 0]} c="#ffffff" map={gradientTexture()} rough={0.3} />
    </group>
  )
}

/** Gallery: clean white cubes that stack and cantilever, then a white tower with gradient fins. */
export function InstagramGallery({ lv }: { lv: number }) {
  const mainW = lv >= 4 ? 2.8 : 2.5
  const mx = lv >= 5 ? -0.75 : -0.2
  const towerH = lv >= 10 ? 6.6 : 5.0
  return (
    <group>
      {/* plaza paving in front */}
      <B s={[mainW + 0.6, 0.06, 0.6]} p={[mx, 0, 1.95]} c="#e4e0e8" r={0.02} />
      <Cube s={[mainW, 1.85, 2.2]} p={[mx, 0, 0.7]} />
      {/* entrance canopy */}
      <B s={[1.0, 0.07, 0.55]} p={[mx + mainW * 0.08, 1.2, 1.98]} map={gradientTexture()} c="#ffffff" r={0.02} />
      {lv >= 4 && (
        <group position={[1.85, 0, 1.25]}>
          <B s={[0.6, 0.3, 0.6]} c="#e4e0e8" r={0.05} />
          <Torus r={0.38} tube={0.1} p={[0, 0.78, 0]} rot={[0, 0.4, 0]} c="#ffffff" map={gradientTexture()} rough={0.35} />
        </group>
      )}
      {lv >= 5 && (
        <>
          {lv >= 6 && (
            <>
              <B s={[1.4, 1.0, 1.4]} p={[1.45, 0, -1.3]} c="#a9dcee" opacity={0.5} glow="#ffd98a" rough={0.1} metal={0.3} r={0.03} />
              {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} s={[0.06, 1.0, 0.06]} p={[1.45 + sx * 0.67, 0, -1.3 + sz * 0.67]} c="#2b2f36" r={0.01} />))}
            </>
          )}
          <Cube s={[1.75, 1.45, 1.75]} p={[1.45, lv >= 6 ? 1.0 : 0, -1.3]} glassFront={lv < 6} />
          {lv >= 6 && <Win s={[1.2, 0.6, 0.04]} p={[1.45, 1.35, -0.42]} />}
        </>
      )}
      {lv >= 7 && <Cube s={[1.6, 1.0, 1.4]} p={[mx - 0.25, 1.97, 0.45]} ry={0.32} />}
      {lv >= 8 && lv < 9 && (
        <group position={[-1.4, 0, -1.55]}>
          <B s={[1.8, 0.08, 1.3]} c="#e4e0e8" r={0.03} />
          <B s={[1.5, 0.04, 1.0]} p={[0, 0.07, 0]} c="#62c3e0" rough={0.1} metal={0.2} r={0.02} />
          <Tree p={[-0.95, 0, -0.55]} kind="blossom" s={0.7} />
        </group>
      )}
      {lv >= 8 && (
        <>
          <Bush p={[2.15, 0, 0.35]} c="#5fb85a" s={0.8} />
          <Tree p={[2.0, 0, -0.2]} kind="tall" s={0.6} />
        </>
      )}
      {lv >= 9 && (
        <group position={[-1.4, 0, -1.55]}>
          <Block s={[1.6, towerH, 1.4]} wall="#f3f1f5" style="glass" roof="#e4e0e8" />
          {[-0.6, -0.3, 0, 0.3, 0.6].map((fx) => (
            <B key={fx} s={[0.08, towerH - 0.3, 0.14]} p={[fx, 0.15, 0.74]} c="#ffffff" map={gradientTexture()} r={0.03} />
          ))}
          {lv >= 10 && (
            <>
              <Cy r={0.06} h={0.8} p={[0, towerH + 0.12, 0]} c="#d8d4dc" />
              <Halo y={towerH + 1.2} />
              <Sp r={0.14} p={[0, towerH + 1.2, 0]} c="#ffffff" emit="#ffd166" />
            </>
          )}
        </group>
      )}
    </group>
  )
}
