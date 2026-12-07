import { eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'

const { brainRuns } = schema

/** Thrown by a job that looked and found nothing to do. Logged as skipped, not failed. */
export class Skip extends Error {}

/** Runs a job and keeps a record of it in the activity log. `fn` returns a one-line summary. */
export async function withRun<T>(
  job: string,
  scope: { businessId?: number | null; platform?: string | null },
  fn: () => Promise<{ summary: string; value: T }>,
): Promise<T> {
  const run = db
    .insert(brainRuns)
    .values({ job, businessId: scope.businessId ?? null, platform: scope.platform ?? null })
    .returning()
    .get()
  const finish = (status: string, summary: string, error = '') =>
    db.update(brainRuns).set({ status, summary, error, finishedAt: new Date().toISOString() }).where(eq(brainRuns.id, run.id)).run()
  try {
    const { summary, value } = await fn()
    finish('done', summary)
    return value
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (e instanceof Skip) finish('skipped', msg)
    else finish('failed', '', msg)
    throw e
  }
}

/** Runs left "running" by a restart can never finish; close them out on boot. */
export function closeStaleRuns() {
  db.update(brainRuns)
    .set({ status: 'failed', error: 'The hub was restarted while this was running.', finishedAt: new Date().toISOString() })
    .where(eq(brainRuns.status, 'running'))
    .run()
}
