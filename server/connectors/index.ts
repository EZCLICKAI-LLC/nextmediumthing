import type { PlatformId } from '../../shared/platforms.ts'
import type { Connector } from './types.ts'
import { tiktok } from './tiktok.ts'
import { youtube } from './youtube.ts'
import { instagram } from './instagram.ts'
import { facebook } from './facebook.ts'
import { x } from './x.ts'
import { reddit } from './reddit.ts'
import { email } from './email.ts'

export const connectors: Record<PlatformId, Connector> = { tiktok, youtube, instagram, facebook, x, reddit, email }
