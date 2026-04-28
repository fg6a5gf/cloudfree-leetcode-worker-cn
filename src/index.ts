import { Hono } from 'hono'
import type { Env } from './types'

const app = new Hono<{ Bindings: Env }>()

app.use('*', async (c, next) => {
  const auth = c.req.header('Authorization')
  if (auth !== `Bearer ${c.env.AUTH_TOKEN}`) {
    return c.json({ error: 'unauthorized' }, 401)
  }
  await next()
})

app.get('/select', (c) => {
  const titleSlug = c.req.query('titleSlug')
  if (!titleSlug) {
    return c.json(
      {
        error: 'Missing or invalid query parameter: titleSlug',
        solution: 'put query after select',
        example: 'https://worker.example.workers.dev/select?titleSlug=two-sum',
      },
      400
    )
  }
  return c.json({ todo: 'next task wires fetch + cache' })
})

export default app
