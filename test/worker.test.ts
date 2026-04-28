import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import { SELF, fetchMock } from 'cloudflare:test'

beforeAll(() => {
  fetchMock.activate()
  fetchMock.disableNetConnect()
})

afterEach(() => {
  // any unconsumed interceptors are a bug; assert none remain
  fetchMock.assertNoPendingInterceptors()
})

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
  fetchMock
    .get('https://leetcode.cn')
    .intercept({ path: '/graphql', method: 'POST' })
    .reply(200, { data: { question } }, { headers: { 'Content-Type': 'application/json' } })
}

function mockLeetCodeError() {
  fetchMock
    .get('https://leetcode.cn')
    .intercept({ path: '/graphql', method: 'POST' })
    .reply(200, { errors: [{ message: 'boom' }] }, { headers: { 'Content-Type': 'application/json' } })
}

describe('worker auth + validation', () => {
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
    const body = (await res.json()) as Record<string, string>
    expect(body.error).toBe('Missing or invalid query parameter: titleSlug')
    expect(body.example).toContain('select?titleSlug=')
  })
})

describe('worker /select integration', () => {
  it('returns 200 with formatted shape on happy path', async () => {
    mockLeetCodeOk()
    const res = await SELF.fetch('https://worker.test/select?titleSlug=two-sum', {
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
    mockLeetCodeOk({ ...sampleQuestion, titleSlug: 'cache-me' })
    const url = 'https://worker.test/select?titleSlug=cache-me'
    const headers = { Authorization: 'Bearer test-token' }

    const r1 = await SELF.fetch(url, { headers })
    expect(r1.status).toBe(200)

    // No new interceptor registered → if worker tries to fetch again, it errors (disableNetConnect).
    const r2 = await SELF.fetch(url, { headers })
    expect(r2.status).toBe(200)
    // Body must match cached
    const body = (await r2.json()) as Record<string, unknown>
    expect(body.titleSlug).toBe('cache-me')
  })

  it('returns 502 when LeetCode GraphQL returns errors[] and does not cache', async () => {
    mockLeetCodeError()
    const url = 'https://worker.test/select?titleSlug=err-slug'
    const headers = { Authorization: 'Bearer test-token' }

    const r1 = await SELF.fetch(url, { headers })
    expect(r1.status).toBe(502)

    // Second call: register a NEW success interceptor; if cache had stored the 502 it would never fire.
    mockLeetCodeOk({ ...sampleQuestion, titleSlug: 'err-slug' })
    const r2 = await SELF.fetch(url, { headers })
    expect(r2.status).toBe(200)
  })
})
