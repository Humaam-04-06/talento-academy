# Work Log — Moiz Ahmed (19 Dec 2026)

**Contributor:** Moiz Ahmed  
**Date:** 19 December 2026  
**Branch:** `main` (earlier 19 Dec work merged via PR #1 from `moiz`)  
**Local Workspace:** `e:\hackhathon`

---

## 18 Dec Verification

All files and setup tasks from 18 Dec were re-verified before starting today's work:

| File / Check | Status | Notes |
| :--- | :--- | :--- |
| `backend/package.json` | Done / Working | Scripts (`dev`, `build`, `start`) and core dependencies (`express`, `dotenv`, `mongoose`, `cors`) intact |
| `backend/tsconfig.json` | Done / Working | Strict TypeScript config (`ES2022`, `CommonJS`, `rootDir: src`, `outDir: dist`) intact |
| `backend/src/app.ts` | Done / Working | Express app with `cors()`, `express.json()`, and `GET /health` route |
| `backend/src/server.ts` | Done / Working | Connects to MongoDB via `connectDB()` and starts HTTP server on `env.port` |
| `backend/src/config/env.ts` | Done / Working | Loads `.env` and validates required variables fail-fast |
| `backend/src/config/db.ts` | Done / Working | `connectDB()` with Mongoose connection lifecycle logging |
| `backend/.env.example` | Done / Working | Variable names only (`PORT=`, `MONGODB_URI=`), no real secrets |
| `npm run build` | Passed | Compiled cleanly with `tsc` (exit code `0`, no errors) |
| `GET /health` | Passed (`200`) | Connected to `127.0.0.1:27017/talento-academy`; `GET http://localhost:5000/health` returned HTTP `200` (`{"status":"ok","uptime":...,"timestamp":"..."}`) |

---

## 19 Dec Work Completed

### 1. Mongoose Models (`backend/src/models/`)

- **`backend/src/models/User.model.ts`** (`User`)
  - Fields: `name` (trimmed string, 2–100 chars), `email` (unique, lowercase, regex-validated), `passwordHash` (`select: false`), `role` (`'student' | 'admin'`, default `'student'`), `timestamps` (`createdAt`, `updatedAt`).
- **`backend/src/models/Course.model.ts`** (`Course`)
  - Fields: `title`, `description`, `category`, `level` (`'beginner' | 'intermediate' | 'advanced'`), `duration`, `outcomes` (`string[]`), `prerequisites` (`string[]`), `isPublished` (boolean, default `false`), `timestamps`.
- **`backend/src/models/Workshop.model.ts`** (`Workshop`)
  - Fields: `title`, `description`, `schedule` (`startDate`, optional `endDate`, `timeSlot`, `timezone`), `format` (`'online' | 'in-person' | 'hybrid'`), `mentor` (`ObjectId` ref `'Mentor'`), `isPublished` (boolean, default `false`), `timestamps`.
- **`backend/src/models/Mentor.model.ts`** (`Mentor`)
  - Fields: `name`, `bio`, `expertise` (non-empty `string[]`), `availability` (`'available' | 'limited' | 'unavailable'`, default `'available'`), `timestamps`.
- **`backend/src/models/FAQ.model.ts`** (`FAQ`)
  - Fields: `question`, `answer`, `category` (default `'General'`), `timestamps`.
- **`backend/src/models/Inquiry.model.ts`** (`Inquiry`)
  - Fields: `studentName`, `studentEmail`, optional `studentPhone`, optional `course` (`ObjectId` ref `'Course'`), optional `workshop` (`ObjectId` ref `'Workshop'`), `learningGoal`, `consent` (boolean, must be `true`), `status` (`'New' | 'Contacted' | 'Resolved'`, default `'New'`), `profilePicture` (optional string, default `''` — stores Cloudinary URL from student registration), `timestamps`.

### 2. Auth Module (`backend/src/modules/auth/`)

- **`backend/src/modules/auth/auth.routes.ts`**
  - Express router exposing `POST /register` and `POST /login`, mounted at `/api/auth` in `backend/src/app.ts`.
- **`backend/src/modules/auth/auth.controller.ts`**
  - `register` and `login` request handlers: validate request body fields, enforce public registration as `student` role, delegate to `auth.service.ts`, and format all responses/errors using `sendSuccess` / `sendError`. (No profile picture on signup — image upload belongs to student registration/inquiries.)
- **`backend/src/modules/auth/auth.service.ts`**
  - `registerUser`: checks duplicate email (`409 AUTH_EMAIL_EXISTS`), hashes password with `bcryptjs` (`SALT_ROUNDS = 10`), creates `User`, and signs a JWT.
  - `loginUser`: fetches user with `+passwordHash`, verifies password via `bcrypt.compare`, throws `401 AUTH_INVALID_CREDENTIALS` on mismatch, and returns `{ user, token }`.
- **Supporting config & utility updates**
  - `backend/src/utils/apiResponse.ts`: Added `AppError`, `sendSuccess`, and `sendError` helpers.
  - `backend/src/config/env.ts` & `backend/.env.example`: Added `JWT_SECRET` (required) and `JWT_EXPIRES_IN` (optional, defaults to `'7d'`).
  - `backend/src/app.ts`: Mounted `authRoutes` at `/api/auth` and `inquiriesRoutes` at `/api/inquiries`, and increased JSON body limit to `5mb` (`express.json({ limit: '5mb' })`) for registration image uploads.

### 2b. Student Registration / Inquiries & Cloudinary Upload

- **`backend/src/integrations/cloudinary.client.ts`**
  - Added signed server-side REST upload helper (`uploadProfilePicture`) using Node's built-in `crypto` and `fetch` (no extra npm dependencies).
  - Uploads images to the `talento-academy/avatars` folder and returns `secure_url`.
  - Configured locally in `backend/.env` (gitignored) with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`; empty placeholders added to `backend/.env.example`.
- **`backend/src/modules/inquiries/`** (`inquiries.routes.ts`, `inquiries.controller.ts`, `inquiries.service.ts`)
  - `POST /api/inquiries`: Validates `studentName`, `studentEmail`, `learningGoal`, `consent === true`, optional `studentPhone`, optional `course` / `workshop` ObjectIds, and optional `profilePicture` (PNG/JPG/WEBP/GIF data URI up to 2 MB or `http(s)://` URL). Uploads image to Cloudinary and saves the resulting URL on the `Inquiry` document.
  - `GET /api/inquiries`: Lists inquiries populated with `course` and `workshop` summaries.
- **Frontend handoff note:** No frontend files were modified. Signup (`POST /api/auth/register`) stays text-only; the student registration form should send optional `profilePicture` to `POST /api/inquiries`.

### 2c. Gemini Multi-Key Provider Support

- Updated `backend/src/config/aiProvider.ts` to support `'gemini'` alongside `'openai'` and parse comma-separated `AI_LLM_API_KEYS` / `AI_EMBEDDING_API_KEYS` into `apiKeys[]`.
- Updated `backend/src/integrations/llm.client.ts` to automatically rotate to the next configured key on `429`, `401`, or `403` responses.
- Configured 3 Gemini API keys locally in `backend/.env` (gitignored) using Google's OpenAI-compatible base URL (`https://generativelanguage.googleapis.com/v1beta/openai`).
- Added empty `AI_LLM_API_KEYS=` placeholder to `backend/.env.example`.

### 3. Agreed API Response & Error Format

All API responses follow a consistent JSON envelope:

**Success Response (`2xx`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6b263eb0be3c76773c6d99f5",
      "name": "Test Student",
      "email": "teststudent@talento.dev",
      "role": "student",
      "createdAt": "2026-12-19T08:22:08.069Z"
    },
    "token": "<jwt-token>"
  }
}
```

**Error Response (`4xx` / `5xx`):**
```json
{
  "success": false,
  "error": {
    "message": "Email is already registered",
    "code": "AUTH_EMAIL_EXISTS"
  }
}
```

### 4. Dependencies Installed

- Runtime: `bcryptjs`, `jsonwebtoken`
- Dev: `tsx` (replaced `ts-node-dev` in `npm run dev` for Node v22 / TypeScript 7.1.2 compatibility), `@types/bcryptjs`, `@types/jsonwebtoken`

### 5. Verification Results

- **TypeScript Build (`npm run build`):** Compiled `backend/src/` to `backend/dist/` via `tsc` with exit code `0` and zero errors.
- **Auth Endpoints:**
  - `POST /api/auth/register`: Created `teststudent@talento.dev` and returned HTTP `201` with `success: true`, user DTO (no password hash exposed), and signed JWT.
  - `POST /api/auth/login`: Authenticated `teststudent@talento.dev` and returned HTTP `200` with `success: true`, user DTO, and signed JWT.
  - Duplicate email registration returned HTTP `409`; invalid password login returned HTTP `401`.
- **Database Schema & Hash Verification (Local MongoDB `127.0.0.1:27017/talento-academy`):**
  - Confirmed `User` record stored a hashed `passwordHash` (not plaintext).
  - Created and read back documents for `Course`, `Mentor`, `Workshop`, `FAQ`, and `Inquiry` without schema errors, then cleaned up test records.
- **Cloudinary Upload Verification:**
  - Tested `POST /api/inquiries` with a PNG data URL — returned HTTP `201` with a live Cloudinary URL (`https://res.cloudinary.com/ikkj7bar/image/upload/v1797706313/talento-academy/avatars/n76jkgirq2eab1eerk2t.png`).
  - Confirmed `backend/.env` is ignored by git (`git status` does not list it).

---

## Files Changed Today

### Merged in PR #1 (`moiz` → `main`)
- `backend/.env.example` (modified)
- `backend/package.json` (modified — switched `dev` script to `tsx watch src/server.ts`)
- `backend/package-lock.json` (modified)
- `backend/src/app.ts` (modified)
- `backend/src/config/env.ts` (modified)
- `backend/src/utils/apiResponse.ts` (created)
- `backend/src/models/User.model.ts` (created)
- `backend/src/models/Course.model.ts` (created)
- `backend/src/models/Workshop.model.ts` (created)
- `backend/src/models/Mentor.model.ts` (created)
- `backend/src/models/FAQ.model.ts` (created)
- `backend/src/models/Inquiry.model.ts` (created)
- `backend/src/modules/auth/auth.routes.ts` (created)
- `backend/src/modules/auth/auth.controller.ts` (created)
- `backend/src/modules/auth/auth.service.ts` (created)
- `md files/moiz19dec.md` (created)

### Later 19 Dec Backend Updates (currently uncommitted on `main`)
- `backend/.env.example` (modified — added `AI_LLM_API_KEYS=`, `CLOUDINARY_CLOUD_NAME=`, `CLOUDINARY_API_KEY=`, `CLOUDINARY_API_SECRET=`)
- `backend/src/app.ts` (modified — `express.json({ limit: '5mb' })`, mounted `/api/inquiries`)
- `backend/src/config/aiProvider.ts` (modified — Gemini provider + multi-key array support)
- `backend/src/integrations/llm.client.ts` (modified — automatic key rotation on `429`/`401`/`403`)
- `backend/src/integrations/cloudinary.client.ts` (created — signed Cloudinary upload helper)
- `backend/src/models/Inquiry.model.ts` (modified — added optional `profilePicture` field)
- `backend/src/modules/inquiries/inquiries.routes.ts` (implemented — `POST /`, `GET /`)
- `backend/src/modules/inquiries/inquiries.controller.ts` (implemented — validation including optional `profilePicture`)
- `backend/src/modules/inquiries/inquiries.service.ts` (implemented — Cloudinary upload + DB persistence)
- `md files/moiz19dec.md` (updated)

*(Note: No `frontend/` files modified; `User.model.ts` and `auth/` remain clean with no image field.)*

---

## Night Push

Latest backend changes are ready to review, commit, and push (kept strictly inside `backend/` and `md files/`).

Suggested commit message:
```text
feat(backend): add Cloudinary avatar upload on register and Gemini multi-key rotation
```
