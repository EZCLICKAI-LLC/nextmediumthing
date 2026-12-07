import type { PlatformId } from '../../shared/platforms.ts'

export interface PublishRequest {
  accountId: number
  title: string
  body: string
}

export interface PublishResult {
  url: string | null
}

/** Raised by the parts of a connector that are built per platform once the owner has trained it. */
export class NotSetUpYet extends Error {
  constructor(what: string) {
    super(what)
  }
}

export type ConnectProgress = 'waiting' | 'connected' | 'closed'

export interface Connector {
  platform: PlatformId
  /** Opens a window for the owner to sign in. Resolves when signed in or the window is closed. */
  connect(accountId: number, onProgress: (p: ConnectProgress) => void): Promise<boolean>
  /** True when a saved login for this account is still valid. */
  checkSession(accountId: number): Promise<boolean>
  /** Forgets the saved login. */
  disconnect(accountId: number): Promise<void>
  publish(req: PublishRequest): Promise<PublishResult>
  /** Reads results for a published post. */
  fetchMetrics(accountId: number, postUrl: string): Promise<Record<string, number>>
}
