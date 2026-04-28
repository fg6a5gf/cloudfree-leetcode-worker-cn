# cloudfree-leetcode-worker

Cloudflare Worker that proxies LeetCode CN GraphQL `selectProblem` for the Obsidian QuickAdd script.

## Setup

```bash
npm install
cp .dev.vars.example .dev.vars   # edit AUTH_TOKEN
npm run dev
```

## Deploy

```bash
wrangler secret put AUTH_TOKEN
npm run deploy
```

## Endpoint

`GET /select?titleSlug=<slug>`
Header: `Authorization: Bearer <token>`
