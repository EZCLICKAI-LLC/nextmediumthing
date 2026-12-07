import { desc, eq, isNull } from 'drizzle-orm'
import { db, schema } from '../../db/client.ts'
import { ask } from '../engine.ts'
import { BRAIN_SYSTEM, buildContext } from '../context.ts'

const { chatMessages } = schema

/** One turn of conversation with the brain about a business (or all of them when businessId is null). */
export async function chat(businessId: number | null, message: string) {
  const scope = businessId === null ? isNull(chatMessages.businessId) : eq(chatMessages.businessId, businessId)
  const history = db.select().from(chatMessages).where(scope).orderBy(desc(chatMessages.id)).limit(12).all().reverse()

  db.insert(chatMessages).values({ businessId, role: 'you', body: message }).run()

  const transcript = history.map((m) => `${m.role === 'you' ? 'Owner' : 'You'}: ${m.body}`).join('\n\n')
  const prompt = `${buildContext(businessId, null)}
# Conversation so far
${transcript || '(this is the start)'}

Owner: ${message}

Answer the owner. Plain text, no headings. If they are teaching you something worth keeping, say in one line what you would save so they can add it to your knowledge.`

  try {
    const reply = await ask({ system: BRAIN_SYSTEM, prompt })
    return db.insert(chatMessages).values({ businessId, role: 'brain', body: reply.trim() }).returning().get()
  } catch (e) {
    // Keep the conversation honest: record that no answer came rather than leaving a dangling question.
    const msg = e instanceof Error ? e.message : String(e)
    db.insert(chatMessages).values({ businessId, role: 'brain', body: `I could not answer: ${msg}` }).run()
    throw e
  }
}
