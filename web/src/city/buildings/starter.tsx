import { B, Cy, Flag, Gable, Sp, shade } from '../kit.tsx'
import { Awning, Crate, StringLights, Umbrella } from '../props.tsx'

/** Level 1: a pop-up tent on a wooden deck, flying the platform's colours. */
export function Tent({ color }: { color: string }) {
  return (
    <group position={[0, 0, 0.2]}>
      <B s={[3.2, 0.1, 2.6]} c="#c79a66" r={0.03} />
      {[-1.2, -0.6, 0, 0.6, 1.2].map((x) => (
        <B key={x} s={[0.02, 0.02, 2.6]} p={[x, 0.1, 0]} c="#a87c4f" r={0} shadow={false} />
      ))}
      <Gable s={[2.4, 1.6, 2.2]} p={[0, 0.1, -0.15]} c="#f3ead6" />
      <B s={[0.16, 0.08, 2.26]} p={[0, 1.66, -0.15]} c={color} r={0.03} />
      <Gable s={[0.95, 0.95, 0.04]} p={[0, 0.1, 0.96]} c="#3a3229" />
      {/* table and stools */}
      <B s={[0.9, 0.05, 0.5]} p={[1.15, 0.6, 1.0]} c="#f7f4ec" r={0.02} />
      <B s={[0.05, 0.5, 0.05]} p={[0.78, 0.1, 1.0]} c="#4a4f55" r={0.01} />
      <B s={[0.05, 0.5, 0.05]} p={[1.52, 0.1, 1.0]} c="#4a4f55" r={0.01} />
      <B s={[0.22, 0.28, 0.22]} p={[1.15, 0.1, 1.5]} c={color} r={0.04} />
      <Crate p={[-1.35, 0.1, 0.8]} />
      <Crate p={[-1.3, 0.46, 0.82]} s={0.32} c="#d6ad7a" />
      <Sp r={0.08} p={[0.5, 1.25, 1.0]} c="#fff6dc" emit="#ffcf7a" shadow={false} />
      <Flag p={[-1.4, 0.1, 1.15]} c={color} h={2.0} />
    </group>
  )
}

/** Level 2: a shipping-container kiosk with an awning, café tables and party lights. */
export function Kiosk({ color }: { color: string }) {
  const rib = shade(color, -0.07)
  return (
    <group>
      <B s={[3.0, 0.08, 2.0]} p={[0, 0, -0.3]} c="#cfc9bb" r={0.02} />
      <B s={[2.8, 1.3, 1.3]} p={[0, 0.08, -0.4]} c={color} r={0.05} rough={0.5} />
      {Array.from({ length: 13 }, (_, i) => (
        <B key={i} s={[0.05, 1.18, 1.32]} p={[-1.32 + i * 0.22, 0.14, -0.4]} c={rib} r={0.01} shadow={false} />
      ))}
      <B s={[1.7, 0.62, 0.06]} p={[-0.2, 0.52, 0.26]} c="#2b2723" r={0.01} />
      <B s={[1.8, 0.07, 0.34]} p={[-0.2, 0.5, 0.4]} c="#f7f4ec" r={0.02} />
      <Sp r={0.06} p={[-0.6, 0.62, 0.42]} c="#ffffff" />
      <Sp r={0.06} p={[-0.3, 0.62, 0.45]} c={shade(color, 0.2)} />
      <Awning w={2.0} p={[-0.2, 1.24, 0.28]} c={color} depth={0.75} />
      {/* rooftop sign */}
      <B s={[1.3, 0.38, 0.08]} p={[0, 1.38, -0.1]} c="#ffffff" r={0.04} />
      <B s={[1.16, 0.26, 0.09]} p={[0, 1.44, -0.1]} c={color} emit={color} r={0.03} />
      {/* A-board */}
      <B s={[0.45, 0.6, 0.05]} p={[1.15, 0, 0.75]} rot={[-0.18, 0, 0]} c="#2d2f33" r={0.02} />
      <Umbrella p={[-1.2, 0, 1.3]} c={color} />
      <Umbrella p={[0.6, 0, 1.5]} c="#ffd166" />
      <StringLights a={[-1.4, 1.35, 0.25]} b={[-1.2, 1.15, 1.3]} n={4} sag={0.12} />
      <StringLights a={[1.4, 1.35, 0.25]} b={[0.6, 1.15, 1.5]} n={5} sag={0.15} />
      <Cy r={0.18} h={0.06} p={[1.6, 0, -1.4]} c="#3b3f44" />
      <Flag p={[1.25, 1.38, -0.8]} c={color} h={1.2} />
    </group>
  )
}
