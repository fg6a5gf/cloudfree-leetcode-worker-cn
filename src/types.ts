export interface Env {
  AUTH_TOKEN: string
}

export interface TopicTag {
  name: string
  slug: string
  translatedName: string | null
}

export interface SolutionRef {
  id: string | null
  canSeeDetail: boolean
}

export interface RawQuestion {
  questionId: string
  questionFrontendId: string
  title: string
  titleSlug: string
  content: string | null
  translatedTitle: string | null
  translatedContent: string | null
  difficulty: 'Easy' | 'Medium' | 'Hard'
  likes: number
  dislikes: number
  isPaidOnly?: boolean
  similarQuestions: string
  exampleTestcases: string
  topicTags: TopicTag[]
  companyTagStats: string | null
  hints: string[]
  solution: SolutionRef | null
}

export interface SelectProblemData {
  question: RawQuestion
}

export interface FormattedQuestion {
  link: string
  questionId: string
  questionFrontendId: string
  questionTitle: string
  questionTranslatedTitle: string | null
  titleSlug: string
  difficulty: string
  isPaidOnly: boolean | undefined
  question: string | null
  exampleTestcases: string
  topicTags: TopicTag[]
  hints: string[]
  solution: SolutionRef | null
  companyTagStats: string | null
  likes: number
  dislikes: number
  similarQuestions: string
}
