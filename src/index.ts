import { Hono } from 'hono'
import { fetchSelectProblem, GraphQLProxyError } from './leetcode.js'
import { formatQuestionData } from './format.js'
import type { Env } from './types.js'

const CACHE_TTL_SECONDS = 60 * 60 * 24

type CachedEntry = {
  body: string
  expiresAt: number
}

const memoryCache = new Map<string, CachedEntry>()

type WorkerCache = {
  match(key: Request): Promise<Response | undefined>
  put(key: Request, value: Response): Promise<void>
}

function getWorkerCache(): WorkerCache | undefined {
  const candidate = (globalThis as { caches?: { default?: WorkerCache } }).caches
  return candidate?.default
}

async function getCachedResponse(cacheKey: Request): Promise<Response | undefined> {
  const cache = getWorkerCache()
  if (cache) return cache.match(cacheKey)

  const cached = memoryCache.get(cacheKey.url)
  if (!cached) return undefined
  if (cached.expiresAt <= Date.now()) {
    memoryCache.delete(cacheKey.url)
    return undefined
  }
  return new Response(cached.body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
    },
  })
}

async function putCachedResponse(cacheKey: Request, body: string, headers: Record<string, string>): Promise<void> {
  const cache = getWorkerCache()
  if (cache) {
    await cache.put(cacheKey, new Response(body, { status: 200, headers }))
    return
  }

  memoryCache.set(cacheKey.url, {
    body,
    expiresAt: Date.now() + CACHE_TTL_SECONDS * 1000,
  })
}

const app = new Hono<{ Bindings: Env }>()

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
  const cached = await getCachedResponse(cacheKey)
  if (cached) return cached

  try {
    const raw = await fetchSelectProblem(titleSlug)
    const formatted = formatQuestionData(raw)
    const body = JSON.stringify(formatted)
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
    }
    await putCachedResponse(cacheKey, body, headers)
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
