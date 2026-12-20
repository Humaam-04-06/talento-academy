# Mock Interview Contract

**Status:** Describes current module-local controller, router, and service contracts. Application mounting and durable persistence are not implemented.

## Routes

The router defines these paths relative to its router:

- `POST /questions` — generate a question set.
- `POST /evaluate` — evaluate answers for an existing question set.

`createInterviewRouter(interviewService: InterviewService)` injects an existing service into controller handlers. The router does not create a service or persistence store. `app.ts` and the shared route index do not currently mount the router, so the full application-level URLs are unconfirmed.

Both handlers use the shared success envelope `{ "success": true, "data": ... }` and error envelope `{ "success": false, "error": { "message": ..., "code": ... } }`.

## Generate questions

### Request

```json
{
  "topic": "Technical problem solving",
  "difficulty": "intermediate",
  "questionCount": 1
}
```

This matches `InterviewQuestionGenerationInput`. The controller requires a non-empty topic of at most 300 characters, one of `beginner`, `intermediate`, or `advanced`, and an integer `questionCount` from 1 through 20. Invalid input returns `400` with `VALIDATION_ERROR`.

### Response

```json
{
  "success": true,
  "data": {
    "interviewId": "<generated identifier>",
    "questions": [
      {
        "questionId": "<generated identifier>",
        "prompt": "Describe how you would approach a technical problem."
      }
    ]
  }
}
```

The response data is `InterviewQuestionGenerationDTO`. The service creates the `interviewId` and question IDs. It returns only the student-facing question DTOs.

## Evaluate answers

### Request

```json
{
  "interviewId": "<identifier returned by generation>",
  "answers": [
    {
      "questionId": "<question identifier returned by generation>",
      "answer": "I would first clarify the requirements, then compare possible approaches."
    }
  ]
}
```

The controller requires a non-empty `interviewId`, a non-empty answers array, unique non-empty question IDs, and non-empty answer text no longer than 12,000 characters. It trims IDs and answer text. The service additionally requires the submitted answer IDs to match every question in the stored set exactly; omitted, unknown, or repeated question IDs are rejected. The service does not accept evaluation criteria from the client.

### Response

```json
{
  "success": true,
  "data": {
    "interviewId": "<identifier returned by generation>",
    "questionEvaluations": [
      {
        "questionId": "<question identifier>",
        "score": 4,
        "maximumScore": 5,
        "feedback": "The response is structured and explains an approach."
      }
    ],
    "totalScore": 4,
    "maximumScore": 5,
    "feedback": {
      "strengths": ["Explains a clear initial step."],
      "weaknesses": [],
      "improvementSuggestions": ["Add a concrete example."]
    },
    "overallEvaluation": "The response presents a reasonable approach."
  }
}
```

The response data is `InterviewEvaluationDTO`. Scores are generated against the stored server-side criteria, and the service validates each score against the criteria's maximum total. The response does not return the criteria themselves.

## Private criteria and persistence boundary

For each generated question, the service creates a student-facing `InterviewQuestionDTO` and a separate `evaluationCriteria` array in `GeneratedInterviewQuestion`. It passes those generated records to `InterviewQuestionSetStore.save(interviewId, questions)`. During evaluation, it calls `get(interviewId)` and supplies the stored question and criteria to the evaluator. Criteria are not part of the generation response DTO or evaluation response DTO.

The interfaces are:

```ts
interface InterviewQuestionSetStore {
  save(interviewId: string, questions: GeneratedInterviewQuestion[]): Promise<void>;
  get(interviewId: string): Promise<GeneratedInterviewQuestion[] | null>;
}

interface InterviewService {
  generateInterviewQuestions(
    input: InterviewQuestionGenerationInput
  ): Promise<InterviewQuestionGenerationDTO>;
  evaluateInterviewAnswers(
    input: InterviewEvaluationInput
  ): Promise<InterviewEvaluationDTO>;
}
```

`createInterviewService(store)` binds these operations to a supplied store. No database adapter is implemented here. The store interface does not define user ownership, expiry, attempts, evaluation-result history, or transaction behavior. The service does not save submitted answers or evaluations as attempt history.

## Error behavior

- Invalid controller input: `400`, `VALIDATION_ERROR`.
- Service validation errors use interview-specific `INTERVIEW_INVALID_INPUT`, `INTERVIEW_INVALID_ANSWERS`, and `INTERVIEW_INCOMPLETE_ANSWERS` codes.
- Missing stored question set: `404`, `INTERVIEW_NOT_FOUND`.
- Invalid model response: `502`, `INTERVIEW_INVALID_AI_RESPONSE`.
- Unexpected errors are returned by the controller as `500`, `INTERNAL_SERVER_ERROR`.

## Integration limits

- Moiz must provide a durable `InterviewQuestionSetStore` implementation and define ownership, expiry, and history requirements.
- Authentication and authorization are not applied by the current interview router/controller.
- The router is exported for integration but is not mounted in the application.
- The shared `contracts/ai-api-contracts.md` currently documents Course Advisor and Academy Assistant, not Mock Interview.
