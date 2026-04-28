import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { SELF } from 'cloudflare:test'

describe('worker auth + validation', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch')
  })
  afterEach(() => {
    fetchSpy.mockRestore()
  })

  it('returns 401 when Authorization header is missing', async () => {
    const res = await SELF.fetch('https://worker.test/select?titleSlug=two-sum')
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'unauthorized' })
  })

  it('returns 401 when Bearer token is wrong', async () => {
    const res = await SELF.fetch('https://worker.test/select?titleSlug=two-sum', {
      headers: { Authorization: 'Bearer wrong' },
    })
    expect(res.status).toBe(401)
  })

  it('returns 400 when titleSlug query param is missing', async () => {
    const res = await SELF.fetch('https://worker.test/select', {
      headers: { Authorization: 'Bearer test-token' },
    })
    expect(res.status).toBe(400)
    const body = await res.json() as Record<string, string>
    expect(body.error).toBe('Missing or invalid query parameter: titleSlug')
    expect(body.example).toContain('select?titleSlug=')
  })
})
