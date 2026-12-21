# Talento Academy

AI-powered Learning Management System (LMS) built for **Code Storm 2026 — Rising Stars**.

- **Production API:** `https://api.minhafragrances.pk` (Vercel + MongoDB Atlas)
- **OpenAPI Spec:** [docs/openapi.yaml](docs/openapi.yaml)
- **Architecture Overview:** [docs/architecture/overview.md](docs/architecture/overview.md)

## Repository Structure

```text
talento-academy/
├── backend/              # Express 5 + TypeScript + Mongoose REST API
├── frontend/             # React 19 + Vite + Tailwind CSS client
├── docs/
│   ├── openapi.yaml      # OpenAPI 3.0.3 contract
│   └── architecture/     # Architecture & LMS flow docs
└── md files/             # Daily work logs & audit reports
```

## Quick Start

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # Fill in required values (never commit .env)
npm run seed              # Optional: seed demo admin/teacher/student/courses
npm run dev               # Runs on http://localhost:5000
```

See [backend/README.md](backend/README.md) for scripts, environment variables, and testing details.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # Set VITE_API_BASE_URL (defaults to http://localhost:5000 in dev)
npm run dev               # Runs on http://localhost:5173
```

## Roles & Core Flow

Three roles share a single login endpoint (`POST /api/auth/login`):
- **`student`** — Applies via the 6-step admission form (`POST /api/admissions`). Placed into a batch by an Admin to activate enrollment.
- **`teacher`** — Invited by Admin via a single-use, expiring link (`POST /api/auth/teachers/invite`). Sets their own password (`POST /api/auth/teachers/accept-invite`). Can only manage assigned courses/batches.
- **`admin`** — Manages courses, curriculum ordering, teacher invitations/assignments, batches, admission decisions, enrollments, and submitted inquiries.

## Environment Variables

Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`.  
Required backend variables: `PORT`, `MONGODB_URI`, `JWT_SECRET`.  
Optional integrations: `JWT_EXPIRES_IN`, `CLOUDINARY_*` (avatars & documents), `AI_LLM_*`, `AI_EMBEDDING_*`, `PINECONE_*`.

> Never commit real `.env` files, API keys, or credentials to git.
