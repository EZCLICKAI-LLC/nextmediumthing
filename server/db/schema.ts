import { integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

const id = () => integer('id').primaryKey({ autoIncrement: true })
const now = (name: string) => text(name).notNull().$defaultFn(() => new Date().toISOString())

export const businesses = sqliteTable('businesses', {
  id: id(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  audience: text('audience').notNull().default(''),
  offer: text('offer').notNull().default(''),
  voice: text('voice').notNull().default(''),
  links: text('links').notNull().default(''),
  color: text('color').notNull().default('#2f9e73'),
  createdAt: now('created_at'),
})

/** One row per business × platform. This is what a building in the city stands for. */
export const accounts = sqliteTable(
  'accounts',
  {
    id: id(),
    businessId: integer('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
    platform: text('platform').notNull(),
    handle: text('handle').notNull().default(''),
    /** not_connected | connecting | connected | expired */
    status: text('status').notNull().default('not_connected'),
    /** approve = nothing goes out until you approve it. auto = the brain posts on its own. */
    autonomy: text('autonomy').notNull().default('approve'),
    connectedAt: text('connected_at'),
    lastCheckedAt: text('last_checked_at'),
  },
  (t) => [uniqueIndex('accounts_business_platform').on(t.businessId, t.platform)],
)

/** Everything the brain knows. */
export const knowledge = sqliteTable('knowledge', {
  id: id(),
  /** global | business | platform */
  scope: text('scope').notNull().default('global'),
  businessId: integer('business_id').references(() => businesses.id, { onDelete: 'cascade' }),
  platform: text('platform'),
  /** fact | voice | playbook | learning | feedback */
  kind: text('kind').notNull().default('fact'),
  title: text('title').notNull().default(''),
  body: text('body').notNull(),
  evidence: text('evidence').notNull().default(''),
  confidence: real('confidence').notNull().default(1),
  /** active | proven | retired. Proven learnings raise the town hall. */
  status: text('status').notNull().default('active'),
  /** you | brain */
  source: text('source').notNull().default('you'),
  createdAt: now('created_at'),
  updatedAt: now('updated_at'),
})

export const goals = sqliteTable(
  'goals',
  {
    id: id(),
    businessId: integer('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
    platform: text('platform').notNull(),
    metric: text('metric').notNull(),
    /** Weekly target. */
    target: real('target').notNull(),
    note: text('note').notNull().default(''),
    createdAt: now('created_at'),
  },
  (t) => [uniqueIndex('goals_business_platform_metric').on(t.businessId, t.platform, t.metric)],
)

export const contentItems = sqliteTable('content_items', {
  id: id(),
  businessId: integer('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull(),
  /** post | reply | email */
  kind: text('kind').notNull().default('post'),
  title: text('title').notNull().default(''),
  body: text('body').notNull().default(''),
  /** The brain's reasoning for this draft. */
  rationale: text('rationale').notNull().default(''),
  topic: text('topic').notNull().default(''),
  /** pending | approved | ready | posted | rejected | failed */
  status: text('status').notNull().default('pending'),
  scheduledAt: text('scheduled_at'),
  postedAt: text('posted_at'),
  externalUrl: text('external_url'),
  /** The post this one was adapted from, when a topic is carried to another platform. */
  parentId: integer('parent_id'),
  feedback: text('feedback').notNull().default(''),
  /** JSON. For cold email written by Martha: the request, her self-score and the judge's score. */
  meta: text('meta').notNull().default(''),
  createdBy: text('created_by').notNull().default('you'),
  createdAt: now('created_at'),
  updatedAt: now('updated_at'),
})

export const metricSnapshots = sqliteTable('metric_snapshots', {
  id: id(),
  businessId: integer('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull(),
  /** Null for a whole-account weekly number. */
  contentItemId: integer('content_item_id'),
  weekStart: text('week_start').notNull(),
  metric: text('metric').notNull(),
  value: real('value').notNull(),
  capturedAt: now('captured_at'),
})

export const buildingXp = sqliteTable(
  'building_xp',
  {
    id: id(),
    businessId: integer('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
    platform: text('platform').notNull(),
    weekStart: text('week_start').notNull(),
    consistency: integer('consistency').notNull().default(0),
    goal: integer('goal').notNull().default(0),
    improvement: integer('improvement').notNull().default(0),
    hits: integer('hits').notNull().default(0),
    total: integer('total').notNull().default(0),
    mainMetricValue: real('main_metric_value').notNull().default(0),
    createdAt: now('created_at'),
  },
  (t) => [uniqueIndex('building_xp_week').on(t.businessId, t.platform, t.weekStart)],
)

export const brainRuns = sqliteTable('brain_runs', {
  id: id(),
  job: text('job').notNull(),
  businessId: integer('business_id'),
  platform: text('platform'),
  /** running | done | failed | skipped */
  status: text('status').notNull().default('running'),
  summary: text('summary').notNull().default(''),
  error: text('error').notNull().default(''),
  startedAt: now('started_at'),
  finishedAt: text('finished_at'),
})

export const chatMessages = sqliteTable('chat_messages', {
  id: id(),
  businessId: integer('business_id'),
  /** you | brain */
  role: text('role').notNull(),
  body: text('body').notNull(),
  createdAt: now('created_at'),
})

export const subreddits = sqliteTable('subreddits', {
  id: id(),
  businessId: integer('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  rules: text('rules').notNull().default(''),
  allowsPromo: integer('allows_promo', { mode: 'boolean' }).notNull().default(false),
  createdAt: now('created_at'),
})

export const emailCampaigns = sqliteTable('email_campaigns', {
  id: id(),
  businessId: integer('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  status: text('status').notNull().default('draft'),
  sent: integer('sent').notNull().default(0),
  replies: integer('replies').notNull().default(0),
  createdAt: now('created_at'),
})
