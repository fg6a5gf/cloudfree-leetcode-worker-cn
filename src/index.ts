import { Hono } from 'hono'
import { fetchSelectProblem, GraphQLProxyError } from './leetcode'
import { formatQuestionData } from './format'
import type { Env } from './types'

const CACHE_TTL_SECONDS = 60 * 60 * 24 // 24h

const app = new Hono<{ Bindings: Env }>()

app.use('*', async (c, next) => {
  const auth = c.req.header('Authorization')
  if (auth !== `Bearer ${c.env.AUTH_TOKEN}`) {
    return c.json({ error: 'unauthorized' }, 401)
  }
  await next()
})

app.get('/select', async (c) => {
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

  const cacheKey = new Request(c.req.url, { method: 'GET' })
  const cache = caches.default

  const cached = await cache.match(cacheKey)
  if (cached) return cached

  try {
    const raw = await fetchSelectProblem(titleSlug)
    const formatted = formatQuestionData(raw)
    const body = JSON.stringify(formatted)
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
    }
    await cache.put(cacheKey, new Response(body, { status: 200, headers }))
    return new Response(body, { status: 200, headers })
  } catch (err) {
    if (err instanceof GraphQLProxyError) {
      return c.json({ errors: err.errors }, 502)
    }
    const message = err instanceof Error ? err.message : 'unknown error'
    return c.json({ error: message }, 502)
  }
})

export default app
