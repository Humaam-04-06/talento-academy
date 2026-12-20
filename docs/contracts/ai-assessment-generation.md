# AI Quiz Generation Contract

**Status:** Proposed generation contract; persistence, module integration, and review APIs are not implemented.

## Scope and workflow boundary

AI generation creates a draft only. A teacher must review the draft and explicitly approve it before any future publish action. A teacher may also reject a draft. Generation never publishes a quiz.

No course-module model or module API is currently defined in the backend. The IDs below are opaque identifiers in this contract; their existence, relationship, and eligibility must be checked by Moiz's course persistence/API work. This generation service does not query Course or Module records. Teacher authentication, teacher/admin permissions, review persistence, and publication endpoints are also outside the current implementation.

## Request shape

The generation service accepts the following input. `topic` and `learningMaterials` are individually optional, but at least one must be supplied so generation has instructional context. `questionTypes` is an array for contract consistency; the current implementation supports only `multiple_choice`.

```json
{
  "courseId": "<existing course identifier>",
  "moduleId": "<existing module identifier>",
  "topic": "Optional topic within the selected module",
  "learningMaterials": [
    "Optional teacher-supplied learning text used to ground the questions."
  ],
  "questionCount": 5,
  "difficulty": "intermediate",
  "questionTypes": ["multiple_choice"]
}
```

| Field | Type | Requirement |
| --- | --- | --- |
| `courseId` | string | Required opaque identifier; existence is not checked by the generation service. |
| `moduleId` | string | Required opaque identifier; module model and association are unconfirmed. |
| `topic` | string | Optional, 1–300 characters when supplied. |
| `learningMaterials` | string[] | Optional, 1–10 non-empty entries, at most 12,000 characters each and 50,000 combined. |
| `questionCount` | integer | Required, 1–20. |
| `difficulty` | `beginner \| intermediate \| advanced` | Required. |
| `questionTypes` | `multiple_choice[]` | Required non-empty array; values must be unique. |

## Generated draft data

The generation service's internal result contains a draft status, student-facing questions, and a separate answer-key array. The answer-key property is server-side data and must not be serialized into a student-facing response.

```ts
interface GeneratedQuizDraft {
  courseId: string;
  moduleId: string;
  status: 'draft';
  questions: QuizQuestionDTO[];
  answerKeys: AssessmentAnswerKey[]; // server-side only
}

interface QuizQuestionDTO {
  questionId: string;
  questionType: 'multiple_choice';
  prompt: string;
  options: AssessmentOptionDTO[];
  points: number;
}

interface AssessmentAnswerKey {
  questionId: string;
  correctOptionId: string;
  explanation: string;
}
```

For an eventual student-facing generation response, return only the draft status and question fields, excluding `answerKeys`. An authorized teacher review view may need correct answers and explanations, but that API and authorization boundary must be defined with Moiz before implementation. A persistence-assigned draft/assessment ID is also required before later submissions can reliably refer to the original answer keys; the current generation-only service does not persist or issue such an ID.

## Generation validation

- The service rejects requests without topic or supplied materials.
- It accepts only the question types listed in `QUIZ_QUESTION_TYPES` (currently multiple choice only).
- Each generated question must have a non-empty prompt, 2–10 distinct non-empty options, a finite positive point value, an in-range integer correct-option index, and a non-empty explanation.
- The model must return exactly the requested number of questions. Invalid model output is rejected rather than repaired silently.
- Generated correct-option indices are converted to server-created option IDs and stored separately from student-facing question DTOs.

## Review and publication lifecycle

1. Generation returns `status: "draft"` only.
2. A teacher reviews the persisted draft and may approve or reject it.
3. Only an approved draft may be published through a separately authorized publication workflow.
4. Admin oversight and permissions must be defined by the core backend role/access-control contract.

No review, approval, rejection, or publication endpoint is defined or implemented here. Do not infer that the existing `student | admin` user roles include teachers.

## Dependencies for Moiz's backend work

- Confirm course and module models, identifier formats, their relationship, and whether only published/eligible course modules may receive quizzes.
- Define persistence for drafts, private answer keys, approval/rejection decisions, and a stable draft ID.
- Define teacher and admin roles, authorization, and audit requirements for review and publishing.
- Define review and publication API routes and the student-safe response projection.
- Confirm whether teacher-supplied learning materials may be retained and how their ownership/access is enforced.
