// Where everything in the city goes. The town hall sits on a round plaza at the centre
// of an island. Each business is a district: a main street running out from the plaza,
// with its seven buildings facing the street. Houses, forest and a skyline fill the rest
// as the city grows. Everything is placed deterministically, so it never reshuffles.
import { rng } from './kit.tsx'

export const PLAZA_R = 10
export const LOT = 6
export const STREET_W = 2.6
export const WALK_W = 1.0
/** Distance from the street's centre line to a lot's centre. */
export const LOT_X = STREET_W / 2 + WALK_W + 0.25 + LOT / 2
export const LOT_ZS = [-10.5, -3.5, 3.5, 10.5]
export const DISTRICT_W = 2 * (LOT_X + LOT / 2) + 0.8
export const DISTRICT_D = LOT_ZS.length * LOT + 2 + 2.6
/** Height of a district's paving above the grass. */
export const SLAB = 0.16

export interface LotSpot {
  x: number
  z: number
  /** Turns the building so its front faces the street. */
  ry: number
}

/**
 * Lots in platform order: TikTok, YouTube Shorts, Instagram, Facebook on the left going out;
 * X, Reddit, Cold email on the right. The far lot on the right is a pocket park (PARK_SPOT).
 */
export const LOT_SPOTS: LotSpot[] = [
  ...LOT_ZS.map((z) => ({ x: -LOT_X, z, ry: Math.PI / 2 })),
  ...LOT_ZS.slice(0, 3).map((z) => ({ x: LOT_X, z, ry: -Math.PI / 2 })),
]
export const PARK_SPOT: LotSpot = { x: LOT_X, z: LOT_ZS[3], ry: -Math.PI / 2 }

export interface DistrictSpot {
  angle: number
  x: number
  z: number
  /** Turns the district so its street runs outward from the plaza (local +z points out). */
  ry: number
}

export interface Placed {
  x: number
  z: number
  ry: number
  s: number
  seed: number
}

export interface TreeSpot extends Placed {
  kind: 'round' | 'pine' | 'tall' | 'blossom'
  color: string
  /** Hidden once this house is built (index into houses), or -1. */
  house: number
  /** Hidden once the skyline goes up. */
  skyline: boolean
}

export interface CityLayout {
  /** Distance from the centre to each district's centre. */
  R: number
  ring: number
  island: number
  districts: DistrictSpot[]
  /** Angle of the plaza fountain and the park: halfway between two districts. */
  gapAngle: number
  park: { x: number; z: number; r: number }
  houses: (Placed & { color: string; roof: string })[]
  towers: (Placed & { w: number; h: number; color: string; style: 'glass' | 'band' | 'grid' })[]
  trees: TreeSpot[]
}

export function districtRadius(n: number): number {
  const base = PLAZA_R + 4 + DISTRICT_D / 2
  if (n <= 2) return base
  // Keep the inner corners of neighbouring districts apart.
  return Math.max(base, DISTRICT_D / 2 + (DISTRICT_W / 2 + 1.2) / Math.tan(Math.PI / n))
}

/** World position of a point given in a district's own coordinates. */
export function toWorld(d: DistrictSpot, lx: number, lz: number): [number, number] {
  const c = Math.cos(d.ry)
  const s = Math.sin(d.ry)
  return [d.x + lx * c + lz * s, d.z - lx * s + lz * c]
}

/** The reverse: a world point in a district's own coordinates. */
function toLocal(d: DistrictSpot, x: number, z: number): [number, number] {
  const dx = x - d.x
  const dz = z - d.z
  const c = Math.cos(d.ry)
  const s = Math.sin(d.ry)
  return [dx * c - dz * s, dx * s + dz * c]
}

const HOUSE_COLORS = ['#f4d35e', '#ee964b', '#f95738', '#7ec4cf', '#9adcb0', '#f7b2bd', '#c3b1e1', '#fdf0d5', '#a0c4ff']
const HOUSE_ROOFS = ['#c8553d', '#3d5a80', '#6d597a', '#2a9d8f', '#b56576', '#495057']
const TOWER_COLORS = ['#2e6f95', '#ece6da', '#d1603d', '#344966', '#6bb5a6', '#f2c14e', '#9aa8c4', '#e07a5f']
const LEAF = ['#5fb85a', '#4aa556', '#7cc95f', '#3f9256', '#93d468']

export const MAX_HOUSES = 30

export function cityLayout(n: number): CityLayout {
  const R = districtRadius(n)
  const ring = R + DISTRICT_D / 2 + 4.5
  const island = ring + 15
  const districts: DistrictSpot[] = Array.from({ length: n }, (_, i) => {
    const angle = Math.PI / 2 + (i * 2 * Math.PI) / n
    return { angle, x: R * Math.cos(angle), z: R * Math.sin(angle), ry: Math.PI / 2 - angle }
  })
  const gapAngle = Math.PI / 2 + (n > 1 ? Math.PI / n : 2.2)
  const parkR = n <= 2 ? 5.5 : Math.min(5.5, Math.max(3, (R + 3) * Math.sin(Math.PI / n) - DISTRICT_W / 2 - 0.8))
  const park = { x: (R + 3) * Math.cos(gapAngle), z: (R + 3) * Math.sin(gapAngle), r: parkR }

  /** Is a point (with a clearance) on something built: plaza, district, avenue, ring road or park? */
  const blocked = (x: number, z: number, clear: number) => {
    const r = Math.hypot(x, z)
    if (r < PLAZA_R + 1 + clear) return true
    if (r > island - 2.5 - clear) return true
    if (Math.abs(r - ring) < 2.8 + clear) return true
    if (Math.hypot(x - park.x, z - park.z) < park.r + 0.8 + clear) return true
    for (const d of districts) {
      const [lx, lz] = toLocal(d, x, z)
      if (Math.abs(lx) < DISTRICT_W / 2 + 0.8 + clear && Math.abs(lz) < DISTRICT_D / 2 + 0.8 + clear) return true
      // the avenue from the plaza out to the ring road
      const along = x * Math.cos(d.angle) + z * Math.sin(d.angle)
      const across = Math.abs(-x * Math.sin(d.angle) + z * Math.cos(d.angle))
      if (along > 0 && along < ring + 2 && across < STREET_W / 2 + WALK_W + 0.6 + clear) return true
    }
    return false
  }

  // Houses: the suburbs, inside the ring road, facing the town hall.
  const rand = rng(11 + n * 7)
  const houses: CityLayout['houses'] = []
  for (let tries = 0; houses.length < MAX_HOUSES && tries < 6000; tries++) {
    const r = PLAZA_R + 4 + rand() * (ring - 4 - PLAZA_R - 4)
    const a = rand() * Math.PI * 2
    const x = r * Math.cos(a)
    const z = r * Math.sin(a)
    if (blocked(x, z, 1.1)) continue
    if (houses.some((h) => Math.hypot(h.x - x, h.z - z) < 2.9)) continue
    houses.push({
      x,
      z,
      ry: -Math.PI / 2 - a,
      s: 0.9 + rand() * 0.25,
      seed: Math.floor(rand() * 1e6),
      color: HOUSE_COLORS[Math.floor(rand() * HOUSE_COLORS.length)],
      roof: HOUSE_ROOFS[Math.floor(rand() * HOUSE_ROOFS.length)],
    })
  }
  // Fill the suburbs from the centre outward.
  houses.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))

  // Skyline: towers on the band beyond the ring road, for the metropolis.
  const towers: CityLayout['towers'] = []
  const count = Math.round((2 * Math.PI * (ring + 9)) / 6.2)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.06
    const r = ring + 6.5 + rand() * 6
    const w = 2.6 + rand() * 1.6
    const x = r * Math.cos(a)
    const z = r * Math.sin(a)
    if (towers.some((t) => Math.hypot(t.x - x, t.z - z) < (t.w + w) / 2 + 1.2)) continue
    towers.push({
      x,
      z,
      ry: -Math.PI / 2 - a,
      s: 1,
      seed: i,
      w,
      // taller towards the back of the view, so they frame the city instead of hiding it
      h: 7 + rand() * 9 + Math.max(0, -Math.sin(a)) * 9,
      color: TOWER_COLORS[Math.floor(rand() * TOWER_COLORS.length)],
      style: (['glass', 'band', 'grid'] as const)[Math.floor(rand() * 3)],
    })
  }

  // Trees everywhere else. Fixed order, so a bigger city shows more of the same forest.
  const trees: TreeSpot[] = []
  for (let tries = 0; trees.length < 340 && tries < 14000; tries++) {
    const r = PLAZA_R + 2 + Math.sqrt(rand()) * (island - 3 - PLAZA_R - 2)
    const a = rand() * Math.PI * 2
    const x = r * Math.cos(a)
    const z = r * Math.sin(a)
    if (blocked(x, z, 0)) continue
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.15)) continue
    const k = rand()
    trees.push({
      x,
      z,
      ry: rand() * Math.PI * 2,
      s: 0.75 + rand() * 0.6,
      seed: tries,
      kind: k < 0.38 ? 'pine' : k < 0.82 ? 'round' : k < 0.93 ? 'tall' : 'blossom',
      color: k < 0.38 ? '#2f8a57' : k > 0.93 ? '#f6a6c8' : LEAF[Math.floor(rand() * LEAF.length)],
      house: houses.findIndex((h) => Math.hypot(h.x - x, h.z - z) < 2.1),
      skyline: towers.some((t) => Math.hypot(t.x - x, t.z - z) < t.w * 0.75 + 0.8),
    })
  }
  return { R, ring, island, districts, gapAngle, park, houses, towers, trees }
}

/** How much of the city is built at each stage (Camp → Metropolis). */
export const HOUSES_AT_TIER = [0, 6, 14, 22, MAX_HOUSES, MAX_HOUSES]
