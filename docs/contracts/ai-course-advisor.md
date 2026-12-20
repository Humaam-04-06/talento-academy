# AI Course Advisor Contract

**Owner:** Muhammad Khalid  
**Date:** 20 Dec 2026  
**Consumers:** Khushboo Alam (frontend), Qamar Uz Zaman (RAG alignment)

## Endpoint

| Feature | Method | Path | Auth |
| :--- | :--- | :--- | :--- |
| Course Advisor | `POST` | `/api/ai/course-advisor` | Required student/teacher/admin session |

Mounting into Express is Moiz Ahmed's route/bootstrap work. The module exports `backend/src/modules/ai/course-advisor/courseAdvisor.routes.ts`.

## Rules

- Personalized advice is available after login.
- The backend derives identity from the Bearer token. Do not send `studentId` or `userId`.
- Recommendations may include only published courses that are currently open for admission.
- Current Course records use `isPublished`. If Moiz later adds `status` or `admissionOpen`, the service already honors those fields.
- Do not invent fees, schedules, mentors, or unpublished courses.
- If no eligible course exists, return an empty recommendation list and an honest reply.

## Request

```json
{
  "message": "I want to become a frontend developer. I know basic HTML and CSS.",
  "language": "en",
  "conversationId": "adv_01",
  "profile": {
    "interests": ["web development", "ui design"],
    "goal": "Get a junior frontend role",
    "skillLevel": "beginner",
    "preferredFormat": "online",
    "weeklyHours": 8
  },
  "history": [
    { "role": "user", "content": "I like building websites." }
  ]
}
```

Headers:

```http
Authorization: Bearer <jwt>
Content-Type: application/json
```

## Success response

```json
{
  "success": true,
  "data": {
    "conversationId": "adv_01",
    "reply": "Based on your beginner HTML/CSS background, a structured frontend course is the best next step.",
    "profile": {
      "interests": ["web development"],
      "goal": "Get a junior frontend role",
      "skillLevel": "beginner"
    },
    "recommendations": [
      {
        "id": "rec_01",
        "offeringType": "course",
        "offeringId": "course_id_from_catalog",
        "title": "Published course title from academy data",
        "level": "beginner",
        "suitabilityScore": 0.91,
        "reasons": ["Matches beginner skill level"],
        "officialPath": "/courses/course_id_from_catalog"
      }
    ],
    "comparison": [
      {
        "offeringId": "course_id_from_catalog",
        "title": "Published course title from academy data",
        "level": "beginner",
        "duration": "8 weeks"
      }
    ],
    "followUpQuestions": ["Do you prefer live workshops or self-paced study?"],
    "disclaimer": "Recommendations are advisory and use published academy courses that are currently open for admission only."
  }
}
```

## Error envelope

```json
{
  "success": false,
  "error": {
    "message": "Sign in is required to use this AI feature",
    "code": "AUTH_REQUIRED"
  }
}
```

Common codes: `AUTH_REQUIRED`, `AUTH_INVALID_TOKEN`, `AI_CLIENT_IDENTITY_REJECTED`, `AI_ADVISOR_INVALID_INPUT`, `AI_NOT_CONFIGURED`, `AI_ADVISOR_INVALID_OUTPUT`, `AI_PROVIDER_TIMEOUT`.
