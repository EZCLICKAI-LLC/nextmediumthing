import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { getRequestListener } from '@hono/node-server'
import { ROOT } from './db/client.ts'
import { businessRoutes, ensureAccounts } from './routes/businesses.ts'
import { connectionRoutes, resetStuckConnections } from './routes/connections.ts'
import { knowledgeRoutes } from './routes/knowledge.ts'
import { brainRoutes } from './routes/brain.ts'
import { goalRoutes } from './routes/goals.ts'
import { contentRoutes } from './routes/content.ts'
import { cityRoutes } from './routes/city.ts'
import { marthaRoutes } from './routes/martha.ts'
import { igRoutes } from './routes/igagent.ts'
import { closeStaleRuns } from './brain/runs.ts'
import { closeAllWindows } from './connectors/browser.ts'
import { startScheduler } from './scheduler.ts'

const HOST = '127.0.0.1' // this machine only; never exposed to the network
const PORT = Number(process.env.PORT) || 4000
const ALLOWED_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`])

const app = new Hono().basePath('/api')

// The hub holds logged-in sessions, so only pages served by the hub itself may call it.
// This stops another website open in your browser from reaching it behind your back.
app.use('*', async (c, next) => {
  if (!ALLOWED_HOSTS.has(c.req.header('host') ?? '')) throw new HTTPException(403, { message: 'Open the hub at its own address.' })
  const origin = c.req.header('origin')
  if (origin && !ALLOWED_HOSTS.has(origin.replace(/^https?:\/\//, ''))) throw new HTTPException(403, { message: 'Requests from other sites are not allowed.' })
  if (c.req.method !== 'GET' && c.req.header('sec-fetch-site') && !['same-origin', 'none'].includes(c.req.header('sec-fetch-site')!)) {
    throw new HTTPException(403, { message: 'Requests from other sites are not allowed.' })
  }
  await next()
})

app.route('/businesses', businessRoutes)
app.route('/accounts', connectionRoutes)
app.route('/knowledge', knowledgeRoutes)
app.route('/brain', brainRoutes)
app.route('/goals', goalRoutes)
app.route('/content', contentRoutes)
app.route('/martha', marthaRoutes)
app.route('/ig', igRoutes)
app.route('/', cityRoutes)

app.notFound((c) => c.json({ error: 'Not found.' }, 404))
app.onError((e, c) => {
  if (e instanceof HTTPException) return c.json({ error: e.message }, e.status)
  if (e instanceof SyntaxError) return c.json({ error: 'The request could not be read.' }, 400)
  console.error('[api]', e)
  return c.json({ error: e instanceof Error ? e.message : 'Something went wrong.' }, 500)
})

const api = getRequestListener(app.fetch)
const dev = process.env.NODE_ENV !== 'production'
const server = createServer()

if (dev) {
  // One process: Vite serves the pages through this same server.
  const { createServer: createVite } = await import('vite')
  const vite = await createVite({ configFile: path.join(ROOT, 'vite.config.ts'), server: { middlewareMode: true, hmr: { server }, forwardConsole: false }, appType: 'spa' })
  server.on('request', (req, res) => (req.url?.startsWith('/api') ? api(req, res) : vite.middlewares(req, res)))
} else {
  const dist = path.join(ROOT, 'dist')
  if (!existsSync(path.join(dist, 'index.html'))) {
    console.error('No built pages found. Run `npm run build` first, or use `npm run dev`.')
    process.exit(1)
  }
  const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' }
  server.on('request', async (req, res) => {
    if (req.url?.startsWith('/api')) return api(req, res)
    const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
    let file = path.join(dist, path.normalize(urlPath))
    // Anything that is not a real file inside dist is a page route: serve the app.
    if (!file.startsWith(dist + path.sep) || !existsSync(file) || !path.extname(file)) file = path.join(dist, 'index.html')
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' })
    res.end(await readFile(file))
  })
}

closeStaleRuns()
resetStuckConnections()
ensureAccounts()
startScheduler()

server.listen(PORT, HOST, () => console.log(`\n  Marketing hub is running at http://${HOST}:${PORT}\n`))

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    await closeAllWindows()
    process.exit(0)
  })
}
