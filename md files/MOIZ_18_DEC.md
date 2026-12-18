# Work Log — Moiz Ahmed (18 Dec 2026)

**Contributor:** Moiz Ahmed  
**Date:** 18 December 2026  
**Repository:** `https://github.com/dev-js-12/talento-academy`  
**Local Workspace:** `e:\hackhathon`

---

## Summary of Work Done

### 1. Repository Setup
- Cloned `https://github.com/dev-js-12/talento-academy` into `e:\hackhathon`.
- Checked initial repository state (`main` branch, 2 initial commits: `da21433` and `09cfe62` containing only `.DS_Store` scaffolding in `backend/` and `frontend/`).
- Created the `md files/` folder outside `backend/` and `frontend/` and added `md files/PROJECT_SUMMARY.md`.

### 2. Backend Project Initialization (`backend/`)
Initialized a Node.js + Express + TypeScript + Mongoose backend inside `backend/`:

- **`backend/package.json`**
  - Configured scripts:
    - `dev`: `ts-node-dev --respawn --transpile-only src/server.ts`
    - `build`: `tsc`
    - `start`: `node dist/server.js`
  - Installed dependencies: `express`, `dotenv`, `mongoose`, `cors`
  - Installed dev dependencies: `typescript`, `ts-node-dev`, `@types/node`, `@types/express`, `@types/cors`
- **`backend/tsconfig.json`**
  - Configured CommonJS TypeScript setup (`target: ES2022`, `module: CommonJS`, `rootDir: src`, `outDir: dist`, `strict: true`, `esModuleInterop: true`).
- **`backend/.env.example`**
  - Added environment variable placeholders (`PORT=`, `MONGODB_URI=`) with no real values or secrets.
- **`backend/.gitignore`**
  - Ignored `node_modules/`, `dist/`, and `.env`.

### 3. Backend Source Files (`backend/src/`)
- **`backend/src/config/env.ts`**
  - Loads environment variables with `dotenv`.
  - Validates `PORT` (integer `1`–`65535`) and `MONGODB_URI`, failing fast with an explicit error if missing or invalid.
- **`backend/src/config/db.ts`**
  - Implemented `connectDB()` using `mongoose.connect(env.mongodbUri)`.
  - Registered `connected`, `error`, and `disconnected` event listeners for clear database logging.
- **`backend/src/app.ts`**
  - Configured Express app with `cors()` and `express.json()` middleware.
  - Added `GET /health` route returning HTTP `200` with `status`, `uptime`, and `timestamp`.
- **`backend/src/server.ts`**
  - Connects to MongoDB via `connectDB()` before starting the Express server on `env.port`.

### 4. Verification
- **`npm run build`**: Compiled TypeScript to `backend/dist/` with exit code `0`.
- **Fail-fast env validation**: Confirmed `node dist/server.js` exits with code `1` and throws `Missing required environment variable(s): PORT, MONGODB_URI` when env vars are unset.
- **Database & `/health` endpoint**: Tested with `PORT=5000` and `MONGODB_URI=mongodb://127.0.0.1:27017/talento-academy`; confirmed MongoDB connected (`127.0.0.1:27017/talento-academy`) and `GET http://localhost:5000/health` returned `200` with `{"status":"ok","uptime":...,"timestamp":"..."}`.

### 5. Git Commit
- Staged and committed all new files (`10 files changed, 2539 insertions(+)`) on branch `main` as commit `0f09b47` under `andy9855 <botplayz985@gmail.com>`.
- Provided `git push -u origin main` / `gh auth login` commands for interactive GitHub authentication.
