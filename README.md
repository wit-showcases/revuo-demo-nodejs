# Demo Blog API

A simple Express + TypeScript + Prisma API used to demonstrate [Revuo](https://revuo.dev) AI code reviews.

Browse the pull requests to see real AI review comments from 4 specialized reviewers.

## Setup

```bash
npm install
npx prisma db push
npm run dev
```

## Endpoints

- `GET /health` — Health check
- `GET /api/posts` — List posts
- `GET /api/posts/:id` — Get post with comments
- `POST /api/posts` — Create post
- `GET /api/users` — List users
