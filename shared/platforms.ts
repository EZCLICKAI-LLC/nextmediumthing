export const PLATFORM_IDS = ['tiktok', 'youtube', 'instagram', 'facebook', 'x', 'reddit', 'email'] as const
export type PlatformId = (typeof PLATFORM_IDS)[number]

export interface MetricDef {
  id: string
  label: string
  /** How a week's value is entered: a total for the week, or a rate in percent. */
  unit: 'count' | 'percent'
}

export interface PlatformDef {
  id: PlatformId
  name: string
  /** What the building is in the city. */
  building: string
  /** Brand-adjacent accent used for the building and its signs. */
  color: string
  /** The metric the building's growth is judged on unless a goal says otherwise. */
  mainMetric: string
  metrics: MetricDef[]
  /** One line on what "doing well" means here; shown in the UI and given to the brain. */
  aim: string
  browser: boolean
}

export const PLATFORMS: Record<PlatformId, PlatformDef> = {
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    building: 'Film studio',
    color: '#19c2c9',
    mainMetric: 'views',
    metrics: [
      { id: 'views', label: 'Views', unit: 'count' },
      { id: 'engagement', label: 'Likes, comments and shares', unit: 'count' },
      { id: 'followers', label: 'Followers', unit: 'count' },
    ],
    aim: 'More views and engagement every week.',
    browser: true,
  },
  youtube: {
    id: 'youtube',
    name: 'YouTube Shorts',
    building: 'Cinema',
    color: '#e5322d',
    mainMetric: 'views',
    metrics: [
      { id: 'views', label: 'Views', unit: 'count' },
      { id: 'engagement', label: 'Likes, comments and shares', unit: 'count' },
      { id: 'followers', label: 'Subscribers', unit: 'count' },
    ],
    aim: 'More views and subscribers every week.',
    browser: true,
  },
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    building: 'Gallery',
    color: '#d6336c',
    mainMetric: 'views',
    metrics: [
      { id: 'views', label: 'Views', unit: 'count' },
      { id: 'engagement', label: 'Likes, comments and saves', unit: 'count' },
      { id: 'followers', label: 'Followers', unit: 'count' },
    ],
    aim: 'More views and engagement every week.',
    browser: true,
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    building: 'Community hall',
    color: '#2f6fdb',
    mainMetric: 'views',
    metrics: [
      { id: 'views', label: 'Views', unit: 'count' },
      { id: 'engagement', label: 'Reactions, comments and shares', unit: 'count' },
      { id: 'followers', label: 'Followers', unit: 'count' },
    ],
    aim: 'More views and engagement every week.',
    browser: true,
  },
  x: {
    id: 'x',
    name: 'X',
    building: 'Broadcast tower',
    color: '#3b4248',
    mainMetric: 'views',
    metrics: [
      { id: 'views', label: 'Impressions', unit: 'count' },
      { id: 'engagement', label: 'Likes, replies and reposts', unit: 'count' },
      { id: 'followers', label: 'Followers', unit: 'count' },
    ],
    aim: 'More impressions and engagement every week.',
    browser: true,
  },
  reddit: {
    id: 'reddit',
    name: 'Reddit',
    building: 'Tavern',
    color: '#e8590c',
    mainMetric: 'karma',
    metrics: [
      { id: 'karma', label: 'Karma gained', unit: 'count' },
      { id: 'replies', label: 'Helpful replies written', unit: 'count' },
      { id: 'followers', label: 'Followers', unit: 'count' },
    ],
    aim: 'Build karma by helping people first. Promotion only where a subreddit allows it.',
    browser: true,
  },
  email: {
    id: 'email',
    name: 'Cold email',
    building: 'Post office',
    color: '#a8562a',
    mainMetric: 'reply_rate',
    metrics: [
      { id: 'reply_rate', label: 'Reply rate', unit: 'percent' },
      { id: 'sent', label: 'Emails sent', unit: 'count' },
      { id: 'replies', label: 'Replies', unit: 'count' },
    ],
    aim: 'A higher reply rate every week.',
    browser: false,
  },
}

export const PLATFORM_LIST = PLATFORM_IDS.map((id) => PLATFORMS[id])

export function isPlatformId(v: unknown): v is PlatformId {
  return typeof v === 'string' && (PLATFORM_IDS as readonly string[]).includes(v)
}

export function metricLabel(platform: PlatformId, metric: string): string {
  return PLATFORMS[platform].metrics.find((m) => m.id === metric)?.label ?? metric
}

/** Monday 00:00 (local) of the week containing `d`, as YYYY-MM-DD. */
export function weekStart(d: Date = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - dow)
  return fmtDate(x)
}

export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const x = new Date(y, m - 1, d)
  x.setDate(x.getDate() + days)
  return fmtDate(x)
}

export function fmtDate(x: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`
}
