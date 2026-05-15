# cloudfree-leetcode-worker

Cloudflare Worker that proxies LeetCode CN GraphQL `selectProblem` for the Obsidian QuickAdd script (`leetcode-quickadd.js`). Replaces a localhost Express server with a free edge endpoint.

## Endpoint

`GET /select?titleSlug=<slug>`

**Headers:**
- `CF-Access-Client-Id: <CLIENT_ID>` — required when Cloudflare Access protects the Worker
- `CF-Access-Client-Secret: <CLIENT_SECRET>` — required when Cloudflare Access protects the Worker

**Responses:**
- `200` — JSON matching the original `formatQuestionData` shape (link, questionId, questionFrontendId, questionTitle, questionTranslatedTitle, titleSlug, difficulty, isPaidOnly, question, exampleTestcases, topicTags, hints, solution, companyTagStats, likes, dislikes, similarQuestions)
- `400` — missing/empty `titleSlug`
- `502` — LeetCode GraphQL error or network failure

Successful responses are cached at the edge for 24h via Cloudflare Cache API, keyed by full URL (so per `titleSlug`).

## Local development

```bash
npm install
npm run dev                      # http://127.0.0.1:8787
npm test                         # vitest in workerd
npm run typecheck
```

## Deploy

```bash
wrangler login
npm run deploy                   # publishes to https://<name>.<account>.workers.dev
```

Protect the deployed Worker with Cloudflare Access Service Auth. Create a Cloudflare Access application for the Worker domain, add a Service Auth policy, then create a service token.

## QuickAdd client update

In `~/Obsidian/.../bin/scripts/leetcode-quickadd.js`:

```js
const API_URL = "https://<name>.<account>.workers.dev/select"
const CF_ACCESS_CLIENT_ID = "<service-token-client-id>"
const CF_ACCESS_CLIENT_SECRET = "<service-token-client-secret>"

// inside getLeetCodeProblem:
const response = await request({
  url: `${API_URL}?titleSlug=${titleSlug}`,
  method: 'GET',
  cache: 'no-cache',
  headers: {
    'Content-Type': 'application/json',
    'CF-Access-Client-Id': CF_ACCESS_CLIENT_ID,
    'CF-Access-Client-Secret': CF_ACCESS_CLIENT_SECRET,
  },
})
```

Store the service token outside source control.

## License

MIT. This project is adapted from [alfaarghya/alfa-leetcode-api](https://github.com/alfaarghya/alfa-leetcode-api), also licensed under MIT. Original copyright notice is retained in `LICENSE`.
