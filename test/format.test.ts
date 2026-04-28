import { describe, it, expect } from 'vitest'
import { formatQuestionData } from '../src/format'
import type { SelectProblemData } from '../src/types'

const sample: SelectProblemData = {
  question: {
    questionId: '1',
    questionFrontendId: '1',
    title: 'Two Sum',
    titleSlug: 'two-sum',
    content: '<p>Given an array...</p>',
    translatedTitle: '两数之和',
    translatedContent: '<p>给定一个数组...</p>',
    difficulty: 'Easy',
    likes: 100,
    dislikes: 5,
    isPaidOnly: false,
    similarQuestions: '[]',
    exampleTestcases: '[2,7,11,15]\n9',
    topicTags: [{ name: 'Array', slug: 'array', translatedName: '数组' }],
    companyTagStats: null,
    hints: ['hint one'],
    solution: { id: 'abc', canSeeDetail: true },
  },
}

describe('formatQuestionData', () => {
  it('maps raw GQL question to client-facing shape', () => {
    const out = formatQuestionData(sample)
    expect(out).toEqual({
      link: 'https://leetcode.cn/problems/two-sum',
      questionId: '1',
      questionFrontendId: '1',
      questionTitle: 'Two Sum',
      questionTranslatedTitle: '两数之和',
      titleSlug: 'two-sum',
      difficulty: 'Easy',
      isPaidOnly: false,
      question: '<p>Given an array...</p>',
      exampleTestcases: '[2,7,11,15]\n9',
      topicTags: [{ name: 'Array', slug: 'array', translatedName: '数组' }],
      hints: ['hint one'],
      solution: { id: 'abc', canSeeDetail: true },
      companyTagStats: null,
      likes: 100,
      dislikes: 5,
      similarQuestions: '[]',
    })
  })

  it('builds link from titleSlug regardless of slug content', () => {
    const out = formatQuestionData({
      ...sample,
      question: { ...sample.question, titleSlug: 'add-two-numbers' },
    })
    expect(out.link).toBe('https://leetcode.cn/problems/add-two-numbers')
  })
})
