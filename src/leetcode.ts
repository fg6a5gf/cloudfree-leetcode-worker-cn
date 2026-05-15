import { SELECT_PROBLEM_QUERY } from './query.js'
import type { SelectProblemData } from './types.js'

export class GraphQLProxyError extends Error {
  constructor(public readonly errors: unknown) {
    super('LeetCode GraphQL returned errors')
    this.name = 'GraphQLProxyError'
  }
}

export async function fetchSelectProblem(titleSlug: string): Promise<SelectProblemData> {
  const response = await fetch('https://leetcode.cn/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
    },
    body: JSON.stringify({
      query: SELECT_PROBLEM_QUERY,
      variables: { titleSlug },
    }),
  })

  const json = (await response.json()) as { data?: SelectProblemData; errors?: unknown }
  if (json.errors) throw new GraphQLProxyError(json.errors)
  if (!json.data) throw new GraphQLProxyError([{ message: 'Empty response' }])
  return json.data
}
