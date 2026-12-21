# Smart Learning Path Contract

**Status:** Describes the current generation code. The module router is not mounted in the application.

## Request

The Learning Path router defines `POST /` relative to its router. `app.ts` and the shared route index do not currently mount this router, so there is no verified application-level URL.

```json
{
  "learningGoal": "Prepare for a role that uses frontend development skills",
  "skills": [
    { "name": "HTML", "level": "beginner" },
    { "name": "CSS", "level": "beginner" }
  ],
  "interests": ["web development"],
  "weeklyHours": 8
}
```

`LearningPathGenerationInput` fields:

| Field | Type | Validation |
| --- | --- | --- |
| `learningGoal` | string | Required, non-empty, at most 1,000 characters. |
| `skills` | `{ name: string, level: CourseLevel }[]` | Required array, at most 50 entries; each name is non-empty and level is `beginner`, `intermediate`, or `advanced`. An empty array is accepted. |
| `interests` | string[] | Required array, at most 50 entries; each entry is non-empty. An empty array is accepted. |
| `weeklyHours` | number | Required, finite, greater than zero. |

The controller trims strings and returns a `400` validation error for malformed input. The service validates the same core constraints. There is no upper bound on weekly hours or an individual interest/skill-name length in the current implementation.

## Success response

The controller uses the shared `{ "success": true, "data": ... }` envelope. The `data` value has the `LearningPathDTO` shape:

```json
{
  "success": true,
  "data": {
    "learningPathId": "<generated identifier>",
    "learningGoal": "Prepare for a role that uses frontend development skills",
    "phases": [
      {
        "order": 1,
        "title": "Build foundational skills",
        "description": "Develop the skills needed for the stated goal.",
        "objectives": [
          { "description": "Practice the learning objective for this phase." }
        ],
        "estimatedDuration": "<AI-generated duration>",
        "recommendedCourses": []
      }
    ],
    "estimatedDuration": "<AI-generated overall duration>"
  }
}
```

`learningPathId` is generated for the response. It does not indicate that a learning path was persisted. The service rejects malformed or empty AI roadmaps and assigns phase order from the returned array position.

## Published-course recommendations

The service queries `Course.find({ isPublished: true })`, selecting the course ID, title, category, level, duration, description, outcomes, and prerequisites. It sends those records to the model as the published course catalog and instructs it to recommend only supplied IDs.

After generation, the service resolves every recommendation against the same in-memory set of published database records. Unknown IDs are dropped, and duplicate course IDs within one phase are dropped. Returned recommendation details (title, category, level, duration) come from the database record; only the recommendation reason comes from the generated roadmap. If no course fits, an empty recommendation array is allowed.

The model response is never used to invent or supply course records. The Course model currently contains course-level fields and has no module, lesson, or enrollment relationship.

## Current limits and future integration boundary

The generation input does not include a current course, module, lesson, course completion, quiz result, or persisted learner profile. Progress-related DTO types exist (`LearningPathProgressDTO` and phase progress types), but no progress endpoint, persistence, or update behavior is implemented.

Moiz's backend work must define the relevant course/module/lesson and learner-progress APIs and their ownership/access rules before those data can be added to generation or used for persisted tracking. No database fields or endpoint paths are specified here.

Course Advisor and Academy Assistant are documented in `docs/contracts/ai-course-advisor.md` and `docs/contracts/ai-academy-assistant.md`. This feature's route is not registered in `app.ts` or the shared route index; its final application URL remains unconfirmed.

## Errors

- Malformed request: `400`, `VALIDATION_ERROR`.
- Invalid or incomplete generated roadmap: `502`, `LEARNING_PATH_INVALID_AI_RESPONSE`.
- Other thrown service/provider errors are currently handled by the controller as `500`, `INTERNAL_SERVER_ERROR`.
