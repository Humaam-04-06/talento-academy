# Talento Academy Backend

Node.js + Express 5 + TypeScript + Mongoose API powering Talento Academy.

## Quick Start

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Verify the server is running:

```bash
curl http://localhost:5000/health
```

## Available Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `tsx watch src/server.ts` | Start local dev server with reload |
| `npm run build` | `tsc` | Compile TypeScript into `dist/` |
| `npm start` | `node dist/server.js` | Run compiled production server |
| `npm run seed` | `tsx src/scripts/seed.ts` | Seed demo users, courses, batch, and LMS records (idempotent) |
| `npm run typecheck` | `tsc --noEmit` | Run strict TypeScript typechecking |
| `npm run lint` | `tsc --noEmit` | Static type/lint check (strict TS) |
| `npm test` | `tsx --test ...` | Run committed unit & LMS test suites |

## Environment Variables

Copy `.env.example` to `.env` and set values locally (never commit `.env`):

- **Required:** `PORT`, `MONGODB_URI`, `JWT_SECRET`
- **Auth:** `JWT_EXPIRES_IN` (defaults to `7d`)
- **Runtime:** `NODE_ENV` (`development` | `production`)
- **Media (Cloudinary):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **AI / RAG:** `AI_LLM_PROVIDER`, `AI_LLM_API_KEY`, `AI_LLM_API_KEYS`, `AI_LLM_MODEL`, `AI_LLM_BASE_URL`, `AI_EMBEDDING_*`, `PINECONE_*`

## API Documentation

- Full OpenAPI 3.0.3 spec: [../docs/openapi.yaml](../docs/openapi.yaml)
- Architecture & LMS flow: [../docs/architecture/overview.md](../docs/architecture/overview.md)

## Standard Response Format

- **Success:** `{ "success": true, "data": ... }`
- **Error:** `{ "success": false, "error": { "message": "...", "code": "..." } }`
