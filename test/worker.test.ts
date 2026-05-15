import { describe, it, expect } from 'vitest'
import { exports } from 'cloudflare:workers'
import { http, HttpResponse } from 'msw'
import { server } from './server'

const worker = exports as unknown as {
  default: {
    fetch: typeof fetch
  }
}

const sampleQuestion = {
  questionId: '1',
  questionFrontendId: '1',
  title: 'Two Sum',
  titleSlug: 'two-sum',
  content: '<p>...</p>',
  translatedTitle: '两数之和',
  translatedContent: null,
  difficulty: 'Easy',
  likes: 1,
  dislikes: 0,
  isPaidOnly: false,
  similarQuestions: '[]',
  exampleTestcases: '',
  topicTags: [],
  companyTagStats: null,
  hints: [],
  solution: null,
}

function mockLeetCodeOk(question = sampleQuestion) {
  server.use(
    http.post('https://leetcode.cn/graphql', () => {
      return HttpResponse.json({ data: { question } })
    })
  )
}

function mockLeetCodeError() {
  server.use(
    http.post('https://leetcode.cn/graphql', () => {
      return HttpResponse.json({ errors: [{ message: 'boom' }] })
    })
  )
}

describe('worker auth + validation', () => {
  it('returns 401 when Authorization header is missing', async () => {
    const res = await worker.default.fetch('https://worker.test/select?titleSlug=two-sum')
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'unauthorized' })
  })

  it('returns 401 when Bearer token is wrong', async () => {
    const res = await worker.default.fetch('https://worker.test/select?titleSlug=two-sum', {
      headers: { Authorization: 'Bearer wrong' },
    })
    expect(res.status).toBe(401)
  })

  it('returns 400 when titleSlug query param is missing', async () => {
    const res = await worker.default.fetch('https://worker.test/select', {
      headers: { Authorization: 'Bearer test-token' },
    })
    expect(res.status).toBe(400)
    const body = (await res.json()) as Record<string, string>
    expect(body.error).toBe('Missing or invalid query parameter: titleSlug')
    expect(body.example).toContain('select?titleSlug=')
  })
})

describe('worker /select integration', () => {
  it('returns 200 with formatted shape on happy path', async () => {
    mockLeetCodeOk()
    const res = await worker.default.fetch('https://worker.test/select?titleSlug=two-sum', {
      headers: { Authorization: 'Bearer test-token' },
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body).toMatchObject({
      link: 'https://leetcode.cn/problems/two-sum',
      questionId: '1',
      questionFrontendId: '1',
      questionTitle: 'Two Sum',
      questionTranslatedTitle: '两数之和',
      titleSlug: 'two-sum',
      difficulty: 'Easy',
    })
  })

  it('caches: second call to same titleSlug does not hit LeetCode', async () => {
    let count = 0
    server.use(
      http.post('https://leetcode.cn/graphql', () => {
        count += 1
        return HttpResponse.json({ data: { question: { ...sampleQuestion, titleSlug: 'cache-me' } } })
      })
    )
    const url = 'https://worker.test/select?titleSlug=cache-me'
    const headers = { Authorization: 'Bearer test-token' }

    const r1 = await worker.default.fetch(url, { headers })
    expect(r1.status).toBe(200)

    const r2 = await worker.default.fetch(url, { headers })
    expect(r2.status).toBe(200)
    const body = (await r2.json()) as Record<string, unknown>
    expect(body.titleSlug).toBe('cache-me')
    expect(count).toBe(1)
  })

  it('returns 502 when LeetCode GraphQL returns errors[] and does not cache', async () => {
    mockLeetCodeError()
    const url = 'https://worker.test/select?titleSlug=err-slug'
    const headers = { Authorization: 'Bearer test-token' }

    const r1 = await worker.default.fetch(url, { headers })
    expect(r1.status).toBe(502)

    mockLeetCodeOk({ ...sampleQuestion, titleSlug: 'err-slug' })
    const r2 = await worker.default.fetch(url, { headers })
    expect(r2.status).toBe(200)
  })
})
