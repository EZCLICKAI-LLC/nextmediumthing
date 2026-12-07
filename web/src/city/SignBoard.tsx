// Signs that stand in the scene itself: drawn once to a canvas, shown on a board that
// always faces the camera. Being real objects, buildings can pass in front of them.
import { useEffect, useMemo, useState } from 'react'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'

const FONT = '"Overpass Variable", "Overpass", "Helvetica Neue", Arial, sans-serif'
const SCALE = 4 // canvas pixels per CSS-ish pixel, for crisp text when zoomed in

interface SignSpec {
  text: string
  /** A level number shown in a white box, or a lighter note such as "Empty lot". */
  badge?: string
  note?: string
  variant: 'blade' | 'selected' | 'district'
  /** Accent for district signs. */
  color?: string
}

function draw({ text, badge, note, variant, color }: SignSpec): { canvas: HTMLCanvasElement; w: number; h: number } {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const size = variant === 'district' ? 30 : 26
  const padX = 16
  const h = variant === 'district' ? 54 : 46
  const main = `${variant === 'district' ? 800 : 700} ${size}px ${FONT}`
  const small = `400 ${size - 5}px ${FONT}`
  ctx.font = main
  const textW = ctx.measureText(text).width
  ctx.font = small
  const noteW = note ? ctx.measureText(note).width + 10 : 0
  ctx.font = main
  const badgeW = badge ? Math.max(30, ctx.measureText(badge).width + 16) + 10 : 0
  const w = Math.ceil(padX * 2 + textW + noteW + badgeW)

  canvas.width = w * SCALE
  canvas.height = h * SCALE
  ctx.scale(SCALE, SCALE)

  const bg = variant === 'selected' ? '#f3c623' : variant === 'district' ? '#fbfcfa' : '#0f6b47'
  const fg = variant === 'blade' ? '#ffffff' : '#1e2426'
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, 7)
  ctx.fill()
  if (variant === 'district') {
    ctx.fillStyle = color ?? '#0f6b47'
    ctx.fillRect(0, h - 8, w, 8)
  } else {
    ctx.strokeStyle = fg
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(4, 4, w - 8, h - 8, 4)
    ctx.stroke()
  }

  const mid = variant === 'district' ? (h - 8) / 2 + 2 : h / 2 + 2
  ctx.textBaseline = 'middle'
  ctx.fillStyle = fg
  ctx.font = main
  ctx.fillText(text, padX, mid)
  let x = padX + textW
  if (note) {
    ctx.font = small
    ctx.globalAlpha = 0.9
    ctx.fillText(note, x + 10, mid)
    ctx.globalAlpha = 1
  }
  if (badge) {
    ctx.font = main
    const bw = badgeW - 10
    ctx.fillStyle = variant === 'selected' ? '#1e2426' : '#ffffff'
    ctx.beginPath()
    ctx.roundRect(x + 10, 9, bw, h - 18, 3)
    ctx.fill()
    ctx.fillStyle = variant === 'selected' ? '#f3c623' : '#0a4f34'
    ctx.textAlign = 'center'
    ctx.fillText(badge, x + 10 + bw / 2, mid)
    ctx.textAlign = 'left'
  }
  return { canvas, w, h }
}

// Text drawn before the web font arrives would be stuck in a fallback face, so redraw once it is ready.
let fontReady = typeof document === 'undefined' || document.fonts.check(`700 26px ${FONT}`)
function useFontReady() {
  const [ready, setReady] = useState(fontReady)
  useEffect(() => {
    if (ready) return
    let live = true
    void Promise.all([document.fonts.load(`700 26px ${FONT}`), document.fonts.load(`800 30px ${FONT}`), document.fonts.load(`400 21px ${FONT}`)])
      .catch(() => undefined)
      .then(() => {
        fontReady = true
        if (live) setReady(true)
      })
    return () => void (live = false)
  }, [ready])
  return ready
}

interface Props extends SignSpec {
  /** Draw over anything in front of it: for the few signs that must never be hidden. */
  onTop?: boolean
  position: [number, number, number]
  /** World units of height. Width follows the text. */
  height?: number
}

export function SignBoard({ position, height = 0.62, text, badge, note, variant, color, onTop }: Props) {
  const ready = useFontReady()
  const { texture, aspect } = useMemo(() => {
    const { canvas, w, h } = draw({ text, badge, note, variant, color })
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return { texture: t, aspect: w / h }
    // `ready` is a dependency so the sign is redrawn in the right typeface.
  }, [text, badge, note, variant, color, ready])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <Billboard position={position}>
      <mesh renderOrder={onTop ? 20 : 0}>
        <planeGeometry args={[height * aspect, height]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} depthTest={!onTop} depthWrite={!onTop} />
      </mesh>
    </Billboard>
  )
}
