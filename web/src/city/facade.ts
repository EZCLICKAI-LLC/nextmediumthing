// Building facades drawn once to a canvas and tiled over walls. A tile is 4 bays wide
// and 4 floors tall; a second canvas holds which windows glow at night. This gives
// every wall real windows for the cost of one texture, instead of a mesh per window.
import * as THREE from 'three'
import type { Condition } from '../../../shared/city.ts'

export type FacadeStyle = 'grid' | 'glass' | 'band' | 'brick' | 'stone' | 'shop' | 'plain'

const BAY = 64
const FLOOR = 80
export const TILE_BAYS = 4
export const TILE_FLOORS = 4
const W = BAY * TILE_BAYS
const H = FLOOR * TILE_FLOORS

function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const GRAY = new THREE.Color('#8e8c86')
function css(hex: string, dead: boolean): string {
  if (!dead) return hex
  return '#' + new THREE.Color(hex).lerp(GRAY, 0.6).multiplyScalar(0.88).getHexString()
}
function lightness(hex: string): number {
  const hsl = { h: 0, s: 0, l: 0 }
  new THREE.Color(hex).getHSL(hsl)
  return hsl.l
}
function adjust(hex: string, dl: number): string {
  const c = new THREE.Color(hex)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + dl)))
  return '#' + c.getHexString()
}

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

function glass(ctx: CanvasRenderingContext2D, r: Rect, dead: boolean, tintShift = 0) {
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w * 0.3, r.y + r.h)
  if (dead) {
    g.addColorStop(0, '#80878a')
    g.addColorStop(1, '#3d4346')
  } else {
    g.addColorStop(0, tintShift ? '#c4e6f2' : '#bfe0f4')
    g.addColorStop(0.45, tintShift ? '#6fb3c4' : '#6ea2c8')
    g.addColorStop(1, tintShift ? '#2f6474' : '#355b7c')
  }
  ctx.fillStyle = g
  ctx.fillRect(r.x, r.y, r.w, r.h)
  // a sky reflection streak
  ctx.save()
  ctx.beginPath()
  ctx.rect(r.x, r.y, r.w, r.h)
  ctx.clip()
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  ctx.beginPath()
  ctx.moveTo(r.x + r.w * 0.1, r.y + r.h)
  ctx.lineTo(r.x + r.w * 0.38, r.y + r.h)
  ctx.lineTo(r.x + r.w * 0.95, r.y)
  ctx.lineTo(r.x + r.w * 0.67, r.y)
  ctx.fill()
  ctx.restore()
}

/** Window openings for one style, in tile pixels. */
function openings(style: FacadeStyle): Rect[] {
  const out: Rect[] = []
  for (let f = 0; f < TILE_FLOORS; f++) {
    const y = f * FLOOR
    if (style === 'band') {
      for (let b = 0; b < TILE_BAYS; b++) out.push({ x: b * BAY + 1, y: y + 22, w: BAY - 2, h: 40 })
      continue
    }
    for (let b = 0; b < TILE_BAYS; b++) {
      const x = b * BAY
      if (style === 'grid') out.push({ x: x + 13, y: y + 16, w: 38, h: 46 })
      else if (style === 'glass') out.push({ x: x + 3, y: y + 9, w: BAY - 6, h: FLOOR - 12 })
      else if (style === 'brick') out.push({ x: x + 18, y: y + 18, w: 28, h: 44 })
      else if (style === 'stone') out.push({ x: x + 20, y: y + 14, w: 24, h: 52 })
      else if (style === 'shop') out.push({ x: x + 5, y: y + 8, w: BAY - 10, h: FLOOR - 8 })
    }
  }
  return out
}

function drawTile(wall: string, style: FacadeStyle, dead: boolean, lit: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const rand = seeded(style.length * 977 + wall.length * 31 + (wall.charCodeAt(1) || 0))
  const wallC = css(wall, dead)
  const light = lightness(wall) > 0.62

  if (lit) {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, W, H)
  } else {
    ctx.fillStyle = wallC
    ctx.fillRect(0, 0, W, H)
    // surface detail
    if (style === 'brick') {
      ctx.strokeStyle = 'rgba(255,240,225,0.18)'
      ctx.lineWidth = 1.5
      for (let y = 0; y < H; y += 10) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
        for (let x = (y / 10) % 2 ? 0 : 11; x < W; x += 22) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x, y + 10)
          ctx.stroke()
        }
      }
      // a few darker bricks
      ctx.fillStyle = 'rgba(0,0,0,0.08)'
      for (let i = 0; i < 60; i++) ctx.fillRect(Math.floor(rand() * 12) * 22, Math.floor(rand() * 32) * 10, 21, 9)
    } else if (style === 'stone') {
      ctx.strokeStyle = 'rgba(0,0,0,0.07)'
      ctx.lineWidth = 1.5
      for (let y = 0; y < H; y += 20) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
      }
    } else if (style === 'plain') {
      ctx.strokeStyle = 'rgba(0,0,0,0.06)'
      ctx.lineWidth = 2
      for (let x = 0; x < W; x += BAY) {
        ctx.beginPath()
        ctx.moveTo(x + 1, 0)
        ctx.lineTo(x + 1, H)
        ctx.stroke()
      }
    }
    // floor slab lines
    if (style !== 'plain' && style !== 'shop') {
      ctx.fillStyle = style === 'glass' || style === 'band' ? adjust(wallC, light ? -0.1 : 0.08) : 'rgba(0,0,0,0.07)'
      for (let f = 0; f < TILE_FLOORS; f++) ctx.fillRect(0, f * FLOOR, W, style === 'glass' ? 6 : 4)
    }
  }

  const frame = light ? '#3b4148' : '#f3f1ec'
  const warm = ['#ffd27a', '#ffe3a6', '#fff0cf', '#ffc061', '#ffe9b8']
  const cool = ['#e4f3ff', '#cfe8ff']
  for (const r of openings(style)) {
    if (lit) {
      const chance = dead ? 0.1 : style === 'shop' ? 0.95 : 0.58
      if (rand() > chance) continue
      const pool = style === 'glass' && rand() < 0.35 ? cool : warm
      ctx.fillStyle = pool[Math.floor(rand() * pool.length)]
      // some rooms have the blinds half down
      const part = rand() < 0.25 ? 0.55 : 1
      ctx.fillRect(r.x + 2, r.y + r.h * (1 - part) + 2, r.w - 4, r.h * part - 4)
      continue
    }
    if (style === 'grid' || style === 'brick' || style === 'stone') {
      ctx.fillStyle = style === 'brick' ? '#f4efe6' : frame
      ctx.fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6)
      if (style === 'stone') {
        ctx.beginPath()
        ctx.arc(r.x + r.w / 2, r.y, r.w / 2 + 3, Math.PI, 0)
        ctx.fill()
      }
      glass(ctx, r, dead)
      if (style === 'stone') {
        ctx.save()
        ctx.beginPath()
        ctx.arc(r.x + r.w / 2, r.y, r.w / 2, Math.PI, 0)
        ctx.clip()
        glass(ctx, { x: r.x, y: r.y - r.w / 2, w: r.w, h: r.w / 2 }, dead)
        ctx.restore()
      }
      // mullion and sill
      ctx.fillStyle = style === 'brick' ? '#f4efe6' : frame
      ctx.fillRect(r.x + r.w / 2 - 1.5, r.y, 3, r.h)
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fillRect(r.x - 5, r.y + r.h + 3, r.w + 10, 4)
    } else if (style === 'glass') {
      glass(ctx, r, dead, 1)
      ctx.fillStyle = adjust(wallC, light ? -0.15 : 0.1)
      ctx.fillRect(r.x + r.w / 2 - 1, r.y, 2, r.h)
    } else if (style === 'band') {
      glass(ctx, r, dead)
      ctx.fillStyle = wallC
      ctx.fillRect(r.x + r.w / 2 - 1, r.y, 2, r.h)
    } else if (style === 'shop') {
      ctx.fillStyle = frame
      ctx.fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 3)
      glass(ctx, r, dead)
      ctx.fillStyle = frame
      ctx.fillRect(r.x, r.y + r.h * 0.32, r.w, 3)
    }
  }
  return canvas
}

interface Tiles {
  map: THREE.CanvasTexture
  emi: THREE.CanvasTexture
}
const tiles = new Map<string, Tiles>()
function tileTextures(wall: string, style: FacadeStyle, dead: boolean): Tiles {
  const key = `${wall}|${style}|${dead}`
  let t = tiles.get(key)
  if (!t) {
    const make = (lit: boolean) => {
      const tex = new THREE.CanvasTexture(drawTile(wall, style, dead, lit))
      tex.colorSpace = THREE.SRGBColorSpace
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      tex.anisotropy = 8
      return tex
    }
    t = { map: make(false), emi: make(true) }
    tiles.set(key, t)
  }
  return t
}

const materials = new Map<string, THREE.MeshStandardMaterial>()

/** A wall material showing `bays` × `floors` windows. Shared between every wall that matches. */
export function facadeMaterial(wall: string, style: FacadeStyle, condition: Condition, night: boolean, bays: number, floors: number) {
  const dead = condition === 'neglected'
  const key = `${wall}|${style}|${dead}|${night}|${bays}|${floors}`
  let m = materials.get(key)
  if (!m) {
    const t = tileTextures(wall, style, dead)
    const map = t.map.clone()
    map.repeat.set(bays / TILE_BAYS, floors / TILE_FLOORS)
    map.needsUpdate = true
    const emi = t.emi.clone()
    emi.repeat.copy(map.repeat)
    emi.needsUpdate = true
    m = new THREE.MeshStandardMaterial({
      map,
      emissiveMap: emi,
      emissive: new THREE.Color(night ? '#ffffff' : '#000000'),
      emissiveIntensity: night ? (style === 'shop' ? 2.6 : 2.1) : 0,
      roughness: style === 'glass' || style === 'band' ? 0.32 : 0.82,
      metalness: style === 'glass' || style === 'band' ? 0.2 : 0,
    })
    materials.set(key, m)
  }
  return m
}

/** The brand gradient strip used on the gallery (warm yellow through pink to violet). */
let gradient: THREE.CanvasTexture | null = null
export function gradientTexture(): THREE.CanvasTexture {
  if (gradient) return gradient
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 8
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 256, 0)
  ;['#ffd166', '#ff8a3d', '#ff3d7f', '#c03fd1', '#6a5cff'].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 8)
  gradient = new THREE.CanvasTexture(c)
  gradient.colorSpace = THREE.SRGBColorSpace
  return gradient
}

/** A soft round glow, used for pools of lamplight on the ground. */
let pool: THREE.CanvasTexture | null = null
export function glowTexture(): THREE.CanvasTexture {
  if (pool) return pool
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.45)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  pool = new THREE.CanvasTexture(c)
  return pool
}
