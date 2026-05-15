import { describe, it, expect } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from './server'
import { fetchSelectProblem, GraphQLProxyError } from '../src/leetcode'

describe('fetchSelectProblem', () => {
  it('POSTs to leetcode.cn/graphql with the selectProblem query and titleSlug variable', async () => {
    let capturedBody: string | undefined
    let capturedHeaders: Headers | undefined

    server.use(
      http.post('https://leetcode.cn/graphql', async ({ request }) => {
        capturedBody = await request.text()
        capturedHeaders = request.headers
        return HttpResponse.json({ data: { question: { titleSlug: 'two-sum' } } })
      })
    )

    await fetchSelectProblem('two-sum')

    expect(capturedHeaders?.get('content-type')).toBe('application/json')
    expect(capturedHeaders?.get('referer')).toBe('https://leetcode.com')
    const parsed = JSON.parse(capturedBody ?? '{}')
    expect(parsed.variables).toEqual({ titleSlug: 'two-sum' })
    expect(parsed.query).toContain('query selectProblem')
  })

  it('returns parsed `data` on success', async () => {
    server.use(
      http.post('https://leetcode.cn/graphql', () => {
        return HttpResponse.json({ data: { question: { titleSlug: 'x' } } })
      })
    )

    const result = await fetchSelectProblem('x')
    expect(result).toEqual({ question: { titleSlug: 'x' } })
  })

  it('throws GraphQLProxyError when response contains errors[]', async () => {
    server.use(
      http.post('https://leetcode.cn/graphql', () => {
        return HttpResponse.json({ errors: [{ message: 'boom' }] })
      })
    )

    await expect(fetchSelectProblem('x')).rejects.toBeInstanceOf(GraphQLProxyError)
  })
})
