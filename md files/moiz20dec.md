# Work Log — Moiz Ahmed (20 Dec 2026)

**Contributor:** Moiz Ahmed  
**Date:** 20 December 2026 (Sunday)  
**Branch:** `feat/moiz-backend`  
**Local Workspace:** `e:\hackhathon`

---

## 19 Dec Re-verification

All baseline checks passed before starting 20 Dec implementation:

| Check | Status | Notes |
| :--- | :--- | :--- |
| `npm run build` | Passed | Compiled cleanly via `tsc` (exit code `0`) |
| `GET /health` | Passed (`200`) | MongoDB connected (`127.0.0.1:27017/talento-academy`), returned `{"status":"ok",...}` |
| `POST /api/auth/register` | Passed (`201`) | Ignored client-supplied `role: "admin"` and created a `student` account |
| `POST /api/auth/login` | Passed (`200`) | Authenticated user and returned signed JWT with `role: "student"` |
| Existing models | Verified | `User`, `Course`, `Workshop`, `Mentor`, `FAQ`, and `Inquiry` compiled cleanly |

---

## 20 Dec Work Completed

### 1. Core LMS Mongoose Models (`backend/src/models/`)

- **`User.model.ts`** (extended) — Roles expanded to `'student' | 'teacher' | 'admin'`, added `status: 'active' | 'pending_invite' | 'inactive'` (default `'active'`), made `passwordHash` conditionally required (not required while `status === 'pending_invite'`).
- **`TeacherInvitation.model.ts`** (new) — `user` ref, `email`, `invitedBy` ref (`User`), `tokenHash` (unique, SHA-256), `expiresAt`, `usedAt`, `status` (`PENDING | ACCEPTED | EXPIRED | REVOKED`).
- **`StudentProfile.model.ts`** (new) — `user` ref (unique), `phone`, `city`, `education`, `bio`, `learningGoals`, `profilePicture`, `enrollmentStatus` (`APPLICANT | ENROLLED | ALUMNI | INACTIVE`).
- **`TeacherProfile.model.ts`** (new) — `user` ref (unique), `bio`, `expertise` (`string[]`), `phone`, `assignedCourses` (`ObjectId[]` ref `'Course'`), `availability`.
- **`AdmissionApplication.model.ts`** (new) — unique `applicationId` (`TA-YYYY-XXXXXXXX`), `user` ref, `course` ref, `applicantSnapshot` (`name`, `email`, `phone`, `city`, `education`, `learningGoal`, `profilePicture`, `consent`), `status` (`PENDING_REVIEW | UNDER_REVIEW | APPROVED | REJECTED | MORE_INFO_REQUIRED`), `reviewNotes`, `reviewedBy`, `reviewedAt`.
- **`Course.model.ts`** (extended) — Added `slug` (sparse unique), `thumbnail`, `admissionOpen` (default `false`), and `status` (`DRAFT | PUBLISHED | CLOSED | ARCHIVED`, default `'DRAFT'`).
- **`CourseModule.model.ts`** (new) — `course` ref, `title`, `description`, `sortOrder`, `isPublished`, indexed on `{ course, sortOrder }`.
- **`Lesson.model.ts`** (new) — `course` ref, `module` ref, `title`, `content`, `durationMinutes`, `sortOrder`, `isPublished`, indexed on `{ module, sortOrder }`.
- **`LearningMaterial.model.ts`** (new) — `course` ref, `module` ref, `lesson` ref, `title`, `type` (`PDF | VIDEO | LINK | DOCUMENT | SLIDES | OTHER`), `url`, `fileKey`.
- **`CourseTeacherAssignment.model.ts`** (new) — `course` ref, `teacher` ref (`User`), optional `batch` ref (`Batch`), `assignedBy` ref, `isActive`, unique compound index `{ course, teacher, batch }`.
- **`Batch.model.ts`** (new) — `course` ref, `name`, `teachers` (`ObjectId[]`), `schedule`, `enrolledStudents` (`ObjectId[]`), `capacity`, `status` (`UPCOMING | ACTIVE | COMPLETED | CANCELLED`), unique compound index `{ course, name }`.
- **`Enrollment.model.ts`** (new) — `student` ref, `course` ref, optional `batch` ref, optional `application` ref, `status` (`PENDING | ACTIVE | COMPLETED | DROPPED | SUSPENDED`, default `'PENDING'`), `activatedBy`, `activatedAt`, unique compound index `{ student, course }`.
- **`Quiz.model.ts`** (new) — `course` ref, optional `module` & `batch` refs, `createdBy` ref, `title`, `description`, `timeLimitMinutes`, `passingScorePercent`, `difficulty`, `source` (`MANUAL | AI_GENERATED`), `isPublished`.
- **`QuizQuestion.model.ts`** (new) — `quiz` ref, `prompt`, `type` (`MCQ | TRUE_FALSE | SHORT_ANSWER`), `options`, `correctAnswer`, `points`, `version`, `source`, `sortOrder`.
- **`QuizAttempt.model.ts`** (new) — `quiz` ref, `student` ref, `attemptNumber`, `status` (`IN_PROGRESS | SUBMITTED | GRADED`), `questionSnapshots` (versioned snapshot at attempt time), `answers`, `startedAt`, `submittedAt`.
- **`QuizResult.model.ts`** (new) — unique `attempt` ref, `quiz` ref, `student` ref, `score`, `totalPoints`, `percentage`, `passed`, `gradedBy`, `feedback`, `gradedAt`.
- **`Notification.model.ts`** (new) — `recipient` ref, `type`, `title`, `message`, `isRead`, `readAt`, `metadata`, indexed on `{ recipient, isRead, createdAt }`.
- **`AcademySettings.model.ts`** (new) — singleton `key` (unique, default `'default'`), `admissionsOpen`, `publicFaqWidgetEnabled`, `publicFaqContext`, `updatedBy`.

### 2. Auth, Role & Course-Assignment Middleware + Teacher Invite Flow

- **`backend/src/middleware/authenticate.ts`** — Verifies Bearer JWT, fetches user, rejects missing/invalid tokens (`401`) and non-active accounts (`403`), attaches `req.user` (`id`, `role`, `email`, `name`).
- **`backend/src/middleware/authorizeRole.ts`** — Restricts routes to one or more roles (`student | teacher | admin`), returning `403 AUTH_FORBIDDEN` otherwise.
- **`backend/src/middleware/authorizeCourseAssignment.ts`** — For `teacher` role routes, checks active `CourseTeacherAssignment` for target `courseId` (and optional `batchId`). Admins bypass.
- **Teacher Invitation Flow (`backend/src/modules/auth/`)**
  > **Clarification note:** Earlier verbal notes mentioned admin creating and emailing a password directly to teachers. That was corrected today to the secure one-time invitation flow:
  - `POST /api/auth/teachers/invite` *(Admin-only)*: Creates a `teacher` user in `pending_invite` status (no password), a `TeacherProfile`, and a `TeacherInvitation` record containing a SHA-256 hashed single-use token expiring in 48 hours. Returns `invitationToken` and `expiresAt`.
  - `POST /api/auth/teachers/accept-invite` *(Public)*: Validates token hash, expiry, and unused status; lets the teacher set their own password; activates the user (`status: 'active'`); marks the invitation `ACCEPTED` with `usedAt` so it cannot be reused; returns `{ user, token }`.
  - `POST /api/auth/login`: Rejects `pending_invite` users (`403 AUTH_INVITE_PENDING`) until they accept their invite.
  - `POST /api/auth/register`: Still ignores any client-supplied `role` field and always creates a `student`.

### 3. Admissions & Course Curriculum CRUD APIs

- **Admissions (`backend/src/modules/admissions/`)** — Mounted at `/api/admissions`:
  - `POST /api/admissions` *(Public)*: Server-side validates that the selected `courseId` is published (`isPublished: true`, `status: 'PUBLISHED'`) **and** open for admission (`admissionOpen: true`); uploads optional `profilePicture` via Cloudinary; creates `student` `User`, `StudentProfile`, and `AdmissionApplication` with unique `applicationId` and `PENDING_REVIEW` status.
  - `GET /api/admissions` *(Admin-only)*: Lists applications (optional `?status=` filter).
  - `GET /api/admissions/:id` *(Admin-only)*: Views one application by `_id` or `applicationId`.
  - `PATCH /api/admissions/:id/status` *(Admin-only)*: Updates status to `PENDING_REVIEW | UNDER_REVIEW | APPROVED | REJECTED | MORE_INFO_REQUIRED` with `reviewNotes`; updates `StudentProfile.enrollmentStatus` to `ENROLLED` when approved.
- **Courses & Curriculum (`backend/src/modules/courses/`)** — Mounted at `/api/courses`:
  - Public: `GET /api/courses/public`, `GET /api/courses/public/:courseId` (only published & admission-open courses).
  - Admin-only Course CRUD: `GET /`, `POST /`, `PATCH /:courseId`, `PATCH /:courseId/publish`, `PATCH /:courseId/close`, `PATCH /:courseId/archive`.
  - Admin-only Module CRUD: `POST /:courseId/modules`, `PATCH /modules/:moduleId` (with explicit `sortOrder`).
  - Admin-only Lesson CRUD: `POST /modules/:moduleId/lessons`, `PATCH /lessons/:lessonId` (with explicit `sortOrder`).
  - Admin-only LearningMaterial CRUD: `POST /lessons/:lessonId/materials`, `PATCH /materials/:materialId`.

### 4. Verification Results

- **`npm run build`**: Passed with exit code `0` and zero TypeScript errors.
- **End-to-end tests against local MongoDB & `http://localhost:5000` (all cleaned up afterward):**
  - `[PASS]` Admin login OK, `role=admin`.
  - `[PASS]` Public register ignored client-supplied `role: "teacher"` and created a `student`.
  - `[PASS]` Teacher invite: non-admin rejected (`403`), pending teacher login blocked (`403`), accept-invite activated account, token reuse rejected (`409`), normal login succeeded with `role=teacher` in JWT.
  - `[PASS]` Course/Module/Lesson/Material CRUD with `sortOrder` worked; `GET /api/courses/public` returned only published & open courses.
  - `[PASS]` Admission submit against draft course rejected (`400`), published/open course succeeded (`201`, `PENDING_REVIEW`, `TA-2026-A49AAB73`), non-admin status update rejected (`403`), admin updated status to `UNDER_REVIEW` (`200`).
  - `[PASS]` Schema create/read smoke test passed for `Batch`, `CourseTeacherAssignment`, `Enrollment`, `Quiz`, `QuizQuestion`, `QuizAttempt`, `QuizResult`, `Notification`, and `AcademySettings`.

---

## Files Changed Today

- `backend/src/app.ts` (modified — mounted `/api/admissions` and `/api/courses`)
- `backend/src/models/User.model.ts` (modified)
- `backend/src/models/Course.model.ts` (modified)
- `backend/src/models/TeacherInvitation.model.ts` (created)
- `backend/src/models/StudentProfile.model.ts` (created)
- `backend/src/models/TeacherProfile.model.ts` (created)
- `backend/src/models/AdmissionApplication.model.ts` (created)
- `backend/src/models/CourseModule.model.ts` (created)
- `backend/src/models/Lesson.model.ts` (created)
- `backend/src/models/LearningMaterial.model.ts` (created)
- `backend/src/models/CourseTeacherAssignment.model.ts` (created)
- `backend/src/models/Batch.model.ts` (created)
- `backend/src/models/Enrollment.model.ts` (created)
- `backend/src/models/Quiz.model.ts` (created)
- `backend/src/models/QuizQuestion.model.ts` (created)
- `backend/src/models/QuizAttempt.model.ts` (created)
- `backend/src/models/QuizResult.model.ts` (created)
- `backend/src/models/Notification.model.ts` (created)
- `backend/src/models/AcademySettings.model.ts` (created)
- `backend/src/middleware/authenticate.ts` (created)
- `backend/src/middleware/authorizeRole.ts` (created)
- `backend/src/middleware/authorizeCourseAssignment.ts` (created)
- `backend/src/modules/auth/auth.service.ts` (modified)
- `backend/src/modules/auth/auth.controller.ts` (modified)
- `backend/src/modules/auth/auth.routes.ts` (modified)
- `backend/src/modules/admissions/admission.validation.ts` (created)
- `backend/src/modules/admissions/admission.service.ts` (created)
- `backend/src/modules/admissions/admission.controller.ts` (created)
- `backend/src/modules/admissions/admission.routes.ts` (created)
- `backend/src/modules/courses/courses.service.ts` (created)
- `backend/src/modules/courses/courses.controller.ts` (created)
- `backend/src/modules/courses/courses.routes.ts` (created)
- `md files/moiz20dec.md` (created)

*(No `frontend/`, AI, RAG, learning-path, interview, or assessment files were modified.)*

---

## Night Push

All changes are staged and ready to commit/push on branch `feat/moiz-backend` (not committed or pushed yet).

Suggested commit message:
```text
feat(backend): add LMS models, teacher invite auth flow, admission and course CRUD
```
