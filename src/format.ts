import type { FormattedQuestion, SelectProblemData } from './types.js'

export function formatQuestionData(data: SelectProblemData): FormattedQuestion {
  const q = data.question
  return {
    link: `https://leetcode.cn/problems/${q.titleSlug}`,
    questionId: q.questionId,
    questionFrontendId: q.questionFrontendId,
    questionTitle: q.title,
    questionTranslatedTitle: q.translatedTitle,
    titleSlug: q.titleSlug,
    difficulty: q.difficulty,
    isPaidOnly: q.isPaidOnly,
    question: q.content,
    exampleTestcases: q.exampleTestcases,
    topicTags: q.topicTags,
    hints: q.hints,
    solution: q.solution,
    companyTagStats: q.companyTagStats,
    likes: q.likes,
    dislikes: q.dislikes,
    similarQuestions: q.similarQuestions,
  }
}
