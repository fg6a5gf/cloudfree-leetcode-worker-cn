import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { fetchMock } from 'cloudflare:test'
import { fetchSelectProblem, GraphQLProxyError } from '../src/leetcode'

beforeAll(() => {
  fetchMock.activate()
  fetchMock.disableNetConnect()
})

afterEach(() => {
  fetchMock.assertNoPendingInterceptors()
})

describe('fetchSelectProblem', () => {
  it('POSTs to leetcode.cn/graphql with the selectProblem query and titleSlug variable', async () => {
    let capturedBody: string | undefined
    let capturedHeaders: Record<string, string> | undefined

    fetchMock
      .get('https://leetcode.cn')
      .intercept({ path: '/graphql', method: 'POST' })
      .reply(200, (opts) => {
        capturedBody = typeof opts.body === 'string' ? opts.body : ''
        capturedHeaders = opts.headers as Record<string, string>
        return { data: { question: { titleSlug: 'two-sum' } } }
      }, { headers: { 'Content-Type': 'application/json' } })

    await fetchSelectProblem('two-sum')

    expect(capturedHeaders?.['content-type']).toBe('application/json')
    expect(capturedHeaders?.['referer']).toBe('https://leetcode.com')
    const parsed = JSON.parse(capturedBody ?? '{}')
    expect(parsed.variables).toEqual({ titleSlug: 'two-sum' })
    expect(parsed.query).toContain('query selectProblem')
  })

  it('returns parsed `data` on success', async () => {
    fetchMock
      .get('https://leetcode.cn')
      .intercept({ path: '/graphql', method: 'POST' })
      .reply(200, { data: { question: { titleSlug: 'x' } } }, { headers: { 'Content-Type': 'application/json' } })

    const result = await fetchSelectProblem('x')
    expect(result).toEqual({ question: { titleSlug: 'x' } })
  })

  it('throws GraphQLProxyError when response contains errors[]', async () => {
    fetchMock
      .get('https://leetcode.cn')
      .intercept({ path: '/graphql', method: 'POST' })
      .reply(200, { errors: [{ message: 'boom' }] }, { headers: { 'Content-Type': 'application/json' } })

    await expect(fetchSelectProblem('x')).rejects.toBeInstanceOf(GraphQLProxyError)
  })
})
