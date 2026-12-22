# Talento Academy — Architecture Overview

## High-Level Structure

```text
backend/src/
├── app.ts                      # Express app bootstrap (CORS, JSON limit, /health, /api router)
├── server.ts                   # Connects MongoDB and starts HTTP listener
├── config/
│   ├── env.ts                  # Fail-fast environment validation
│   ├── db.ts                   # Mongoose connection lifecycle
│   └── aiProvider.ts           # LLM / embedding / Pinecone config
├── middleware/
│   ├── authenticate.ts         # Verifies Bearer JWT, rejects inactive/pending users
│   ├── authorizeRole.ts        # Role guard (student | teacher | admin)
│   └── authorizeCourseAssignment.ts  # Ensures teacher is assigned to target course/batch
├── models/                     # Mongoose schemas (User, Course, Batch, Enrollment, Quiz*, etc.)
├── routes/index.ts             # Central /api router mounting every module
├── utils/
│   ├── apiResponse.ts          # AppError, sendSuccess, sendError helpers
│   └── academyLifecycle.ts     # Batch/course admission deadline lifecycle sync
├── scripts/
│   └── seed.ts                 # Idempotent demo data seeder
└── modules/
    ├── auth/                   # Shared login, student register, teacher invite flow
    ├── admissions/             # 6-step trimmed admission submission & admin review
    ├── courses/                # Course lifecycle, modules, lessons, materials, reorder
    ├── teachers/               # Admin teacher management + /me* self-service routes
    ├── students/               # Admin student listing + /me* self-service routes
    ├── course-assignments/     # Assign/unassign teachers to courses & batches
    ├── batches/                # Batch CRUD, schedule, capacity, status
    ├── enrollments/            # Batch placement (PENDING -> ACTIVE) & listing
    ├── assignments/            # Teacher assignments, student submissions, grading
    ├── inquiries/              # Public submit (POST), admin-only list (GET)
    ├── quizzes/                # Mongo-persisted quizzes, snapshots, timed attempts, grading & publication
    ├── faqs/, workshops/, mentors/, settings/
    └── ai/, assessment/, interview/, learning-path/
```

## Auth & Role Model

- One shared login (`POST /api/auth/login`) for `student`, `teacher`, and `admin`.
- Public `POST /api/auth/register` always forces `role: 'student'` (client-supplied roles are ignored).
- **Teacher Invitation Flow:**
  1. Admin calls `POST /api/auth/teachers/invite` → creates `User` (`role: 'teacher'`, `status: 'pending_invite'`, no password), `TeacherProfile`, and `TeacherInvitation` with a SHA-256 hashed single-use token (48h expiry).
  2. Teacher cannot log in while `pending_invite` (`403 AUTH_INVITE_PENDING`).
  3. Teacher calls `POST /api/auth/teachers/accept-invite` with `token`, `name`, `email`, and their own `password` → account activates, token is marked `ACCEPTED` and cannot be reused (`409`).
- Protected routes enforce `authenticate` + `authorizeRole(...)`. Teacher-scoped routes additionally enforce `authorizeCourseAssignment`.

## End-to-End LMS Flow

```text
Admin creates Course (DRAFT)
  → Adds Modules & Lessons (explicit sortOrder, bulk reorder) & Learning Materials
  → Publishes Course (PUBLISHED, admissionOpen: true)
  → Invites Teacher → Teacher accepts invite → Admin assigns Teacher to Course/Batch

Student submits 6-step Admission Application (POST /api/admissions)
  → Creates User (student) + StudentProfile + AdmissionApplication (PENDING_REVIEW)
  → Server validates course is PUBLISHED + admissionOpen=true
  → Rejects any removed/unknown fields (strict allowlist)

Admin reviews Application (PATCH /api/admissions/:id/status)
  → APPROVED creates a PENDING Enrollment (NOT yet ACTIVE)

Admin places APPROVED Student into a Batch (POST /api/enrollments)
  → Enrollment transitions PENDING → ACTIVE
  → StudentProfile.enrollmentStatus becomes ENROLLED

Teacher creates Assignment for Course/Batch (POST /api/assignments)
  → ACTIVE enrolled Student submits (POST /api/assignments/:id/submissions)
  → Assigned Teacher grades (PATCH /api/assignments/submissions/:id/grade)

Teacher creates a quiz with versioned questions (POST /api/quizzes)
  → Enrolled student starts a timed attempt; question versions are snapshotted
  → Answers autosave; the server submits expired attempts and auto-scores objective questions
  → Teacher grades subjective responses and finalizes the result
  → Student can read the result only after publication
```

## Module Mounts and Release Notes

The central `/api` router mounts auth, admissions, courses, teachers,
course-assignments, batches, enrollments, assignments, students, inquiries,
FAQs, workshops, mentors, AI, learning-path, quizzes, and settings exactly once.
Assessment generation and interview routes are nested under `/api/ai/assessment`
and `/api/ai/mock-interview`; they are not separately mounted at the root.
The official persisted quiz lifecycle is under `/api/quizzes`. Public workshop listing is available at
`GET /api/workshops/public`; workshop mutations require an Admin role.
