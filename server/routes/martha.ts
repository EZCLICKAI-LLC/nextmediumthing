import { Hono } from 'hono'
import { listProjects, readProject, saveProjectFile, setUpProject, status } from '../martha/index.ts'
import { bad, int } from './util.ts'

export const marthaRoutes = new Hono()

marthaRoutes.get('/', (c) => c.json({ ...status(), projects: listProjects() }))

/** A business's Martha project: her CONTEXT file and the owner's notes. */
marthaRoutes.get('/business/:id', (c) => c.json(readProject(int(c.req.param('id')))))

marthaRoutes.post('/business/:id/setup', (c) => {
  const id = int(c.req.param('id'))
  setUpProject(id)
  return c.json(readProject(id))
})

marthaRoutes.put('/business/:id/:file', async (c) => {
  const file = c.req.param('file')
  if (file !== 'context' && file !== 'notes') throw bad('Unknown file.', 404)
  const b = await c.req.json()
  if (typeof b.text !== 'string' || b.text.length > 200_000) throw bad('Send the file text.')
  if (file === 'context' && !b.text.trim()) throw bad("The context file can't be empty: Martha only claims what it says.")
  return c.json(saveProjectFile(int(c.req.param('id')), file, b.text))
})
