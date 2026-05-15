# cloudfree-leetcode-worker

Cloudflare Worker that proxies LeetCode CN GraphQL `selectProblem` for the Obsidian QuickAdd script (`leetcode-quickadd.js`). Replaces a localhost Express server with a free edge endpoint.

## Endpoint

`GET /select?titleSlug=<slug>`

**Headers:**
- `Authorization: Bearer <AUTH_TOKEN>` — required

**Responses:**
- `200` — JSON matching the original `formatQuestionData` shape (link, questionId, questionFrontendId, questionTitle, questionTranslatedTitle, titleSlug, difficulty, isPaidOnly, question, exampleTestcases, topicTags, hints, solution, companyTagStats, likes, dislikes, similarQuestions)
- `400` — missing/empty `titleSlug`
- `401` — missing/wrong Bearer token
- `502` — LeetCode GraphQL error or network failure

Successful responses are cached at the edge for 24h via Cloudflare Cache API, keyed by full URL (so per `titleSlug`).

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars   # set AUTH_TOKEN
npm run dev                      # http://127.0.0.1:8787
npm test                         # vitest in workerd
npm run typecheck
```

## Deploy

```bash
wrangler login
wrangler secret put AUTH_TOKEN   # paste a random token, e.g. `openssl rand -hex 32`
npm run deploy                   # publishes to https://<name>.<account>.workers.dev
```

## QuickAdd client update

In `~/Obsidian/.../bin/scripts/leetcode-quickadd.js`:

```js
const API_URL = "https://<name>.<account>.workers.dev/select"
const AUTH_TOKEN = "<same token as wrangler secret>"

// inside getLeetCodeProblem:
const response = await request({
  url: `${API_URL}?titleSlug=${titleSlug}`,
  method: 'GET',
  cache: 'no-cache',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${AUTH_TOKEN}`,
  },
})
```

(Or expose `AUTH_TOKEN` as a QuickAdd setting instead of hardcoding it.)

## License

MIT. This project is adapted from [alfaarghya/alfa-leetcode-api](https://github.com/alfaarghya/alfa-leetcode-api), also licensed under MIT. Original copyright notice is retained in `LICENSE`.
