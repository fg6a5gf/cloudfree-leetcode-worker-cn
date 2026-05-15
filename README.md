# cloudfree-leetcode-worker

Node/Docker service that proxies LeetCode CN GraphQL `selectProblem` for the Obsidian QuickAdd script (`leetcode-quickadd.js`). Replaces a localhost Express server with a small Hono API.

## Endpoint

`GET /select?titleSlug=<slug>`

**Responses:**
- `200` — JSON matching the original `formatQuestionData` shape (link, questionId, questionFrontendId, questionTitle, questionTranslatedTitle, titleSlug, difficulty, isPaidOnly, question, exampleTestcases, topicTags, hints, solution, companyTagStats, likes, dislikes, similarQuestions)
- `400` — missing/empty `titleSlug`
- `502` — LeetCode GraphQL error or network failure

Successful responses are cached for 24h. Docker/Node uses in-memory cache, so cache is cleared on container restart.

## Local development

```bash
npm install
npm run dev:node                  # http://127.0.0.1:3000
npm test
npm run typecheck
```

## Docker

```bash
docker build -t cloudfree-leetcode-worker .
docker run --rm -p 3000:3000 cloudfree-leetcode-worker
```

Test:

```bash
curl -i 'http://127.0.0.1:3000/select?titleSlug=two-sum'
```

## QuickAdd client update

In `~/Obsidian/.../bin/scripts/leetcode-quickadd.js`:

```js
const API_URL = "http://127.0.0.1:3000/select"

// inside getLeetCodeProblem:
const response = await request({
  url: `${API_URL}?titleSlug=${titleSlug}`,
  method: 'GET',
  cache: 'no-cache',
  headers: {
    'Content-Type': 'application/json',
  },
})
```

If you expose the container publicly, put authentication in front of it at the reverse proxy layer.

## License

MIT. This project is adapted from [alfaarghya/alfa-leetcode-api](https://github.com/alfaarghya/alfa-leetcode-api), also licensed under MIT. Original copyright notice is retained in `LICENSE`.
