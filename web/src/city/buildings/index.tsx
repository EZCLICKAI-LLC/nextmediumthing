import type { PlatformId } from '../../../../shared/platforms.ts'
import { PLATFORMS } from '../../../../shared/platforms.ts'
import { Kiosk, Tent } from './starter.tsx'
import { TikTokStudio } from './tiktok.tsx'
import { YouTubeCinema } from './youtube.tsx'
import { InstagramGallery } from './instagram.tsx'
import { FacebookHall } from './facebook.tsx'
import { XTower } from './x.tsx'
import { RedditTavern } from './reddit.tsx'
import { EmailPostOffice } from './email.tsx'

const BY_PLATFORM: Record<PlatformId, (p: { lv: number }) => React.ReactNode> = {
  tiktok: TikTokStudio,
  youtube: YouTubeCinema,
  instagram: InstagramGallery,
  facebook: FacebookHall,
  x: XTower,
  reddit: RedditTavern,
  email: EmailPostOffice,
}

/** The building for a platform at a level (1–10). Tent, then stall, then the platform's own building. */
export function PlatformBuilding({ platform, level }: { platform: PlatformId; level: number }) {
  if (level <= 1) return <Tent color={PLATFORMS[platform].color} />
  if (level === 2) return <Kiosk color={PLATFORMS[platform].color} />
  const Building = BY_PLATFORM[platform]
  return <Building lv={Math.min(10, level)} />
}
