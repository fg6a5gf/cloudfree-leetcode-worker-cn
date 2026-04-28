import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fetchSelectProblem, GraphQLProxyError } from '../src/leetcode'

describe('fetchSelectProblem', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch')
  })
  afterEach(() => {
    fetchSpy.mockRestore()
  })

  it('POSTs to leetcode.cn/graphql with the selectProblem query and titleSlug variable', async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ data: { question: { titleSlug: 'two-sum' } } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )

    await fetchSelectProblem('two-sum')

    expect(fetchSpy).toHaveBeenCalledOnce()
    const [url, init] = fetchSpy.mock.calls[0]!
    expect(url).toBe('https://leetcode.cn/graphql')
    expect(init?.method).toBe('POST')
    const headers = new Headers(init?.headers as HeadersInit)
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(headers.get('Referer')).toBe('https://leetcode.com')
    const body = JSON.parse(init?.body as string)
    expect(body.variables).toEqual({ titleSlug: 'two-sum' })
    expect(body.query).toContain('query selectProblem')
  })

  it('returns parsed `data` on success', async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ data: { question: { titleSlug: 'x' } } }), { status: 200 })
    )
    const result = await fetchSelectProblem('x')
    expect(result).toEqual({ question: { titleSlug: 'x' } })
  })

  it('throws GraphQLProxyError when response contains errors[]', async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ errors: [{ message: 'boom' }] }), { status: 200 })
    )
    await expect(fetchSelectProblem('x')).rejects.toBeInstanceOf(GraphQLProxyError)
  })
})
