# Talento Academy — AI API Contracts

**Owner:** Muhammad Khalid  
**Workstream:** AI scope and contract definition  
**Dates:** 18 Dec 2026 (draft)  
**Status:** Draft for frontend/backend parallel work

This document freezes the request/response contracts for:

1. Personalized Course Advisor
2. Academy Assistant (RAG)

All AI endpoints use the same envelope already agreed for core APIs.

## Shared response envelope

Success:

```json
{
  "success": true,
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "error": {
    "message": "Human readable message",
    "code": "MACHINE_CODE"
  }
}
```

## AI provider decision

18 Dec task: confirm LLM and embedding providers with the team.

| Concern | Options considered | Proposed selection | Decision status |
| :--- | :--- | :--- | :--- |
| LLM | OpenAI, Google Gemini, Anthropic | OpenAI (`gpt-4o-mini`) | **Pending team confirmation** |
| Embeddings | OpenAI, Gemini, local MiniLM | OpenAI (`text-embedding-3-small`) | **Pending team confirmation** |
| Vector store | Pinecone (shared client only) | Pinecone | **Agreed** — one shared Pinecone client in `backend/src/integrations/pinecone.client.ts` |

Rules:

- Provider keys stay in backend environment variables only.
- Qamar's RAG code must reuse Khalid's Pinecone and embeddings adapters.
- Academy answers must be grounded in approved sources. The model must not invent course fees, schedules, mentor details, or policies.

Proposed backend env names are listed in `backend/.env.example`.

## Endpoints

| Feature | Method | Path | Auth |
| :--- | :--- | :--- | :--- |
| Course Advisor | `POST` | `/api/ai/course-advisor` | Public (optional student token later) |
| Academy Assistant | `POST` | `/api/ai/academy-assistant` | Public (optional student token later) |

Mounting into the Express app is scheduled for 21 Dec (`backend/src/modules/ai/ai.routes.ts`).

---

## 1. Personalized Course Advisor

Understands interests, goals, and current skill level, then recommends **published** academy offerings only.

### Request `POST /api/ai/course-advisor`

```json
{
  "message": "I want to become a frontend developer. I know basic HTML and CSS.",
  "language": "en",
  "conversationId": "optional-existing-id",
  "profile": {
    "interests": ["web development", "ui design"],
    "goal": "Get a junior frontend role",
    "skillLevel": "beginner",
    "preferredFormat": "online",
    "weeklyHours": 8
  },
  "history": [
    {
      "role": "user",
      "content": "I like building websites."
    },
    {
      "role": "assistant",
      "content": "What is your current skill level?"
    }
  ],
  "feedback": {
    "recommendationId": "optional-previous-recommendation-id",
    "rating": "helpful",
    "comment": "Show more beginner options"
  }
}
```

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `message` | string | yes | Latest student message |
| `language` | `"en"` \| `"ur"` | no | Default `"en"` |
| `conversationId` | string | no | Continue a previous advisor session |
| `profile.interests` | string[] | no | |
| `profile.goal` | string | no | |
| `profile.skillLevel` | `"beginner"` \| `"intermediate"` \| `"advanced"` | no | |
| `profile.preferredFormat` | `"online"` \| `"in-person"` \| `"hybrid"` | no | |
| `profile.weeklyHours` | number | no | |
| `history` | `{ role, content }[]` | no | Prior turns |
| `feedback` | object | no | Used to refine suggestions |

### Success response `200`

```json
{
  "success": true,
  "data": {
    "conversationId": "adv_01",
    "reply": "Based on your beginner HTML/CSS background, a structured frontend course is the best next step.",
    "profile": {
      "interests": ["web development"],
      "goal": "Get a junior frontend role",
      "skillLevel": "beginner",
      "preferredFormat": "online",
      "weeklyHours": 8
    },
    "recommendations": [
      {
        "id": "rec_01",
        "offeringType": "course",
        "offeringId": "course_placeholder_id",
        "title": "Published course title from academy data",
        "level": "beginner",
        "suitabilityScore": 0.91,
        "reasons": [
          "Matches beginner skill level",
          "Covers the stated frontend goal"
        ],
        "officialPath": "/courses/course_placeholder_id"
      }
    ],
    "comparison": [
      {
        "offeringId": "course_placeholder_id",
        "title": "Published course title from academy data",
        "level": "beginner",
        "duration": "8 weeks",
        "format": "online"
      }
    ],
    "followUpQuestions": [
      "Do you prefer live workshops or self-paced study?"
    ],
    "disclaimer": "Recommendations are advisory and use published academy offerings only."
  }
}
```

### Error codes

| HTTP | Code | When |
| :--- | :--- | :--- |
| 400 | `AI_INVALID_REQUEST` | Missing `message` or invalid field types |
| 422 | `AI_NO_PUBLISHED_OFFERINGS` | No published courses/workshops available to recommend |
| 502 | `AI_PROVIDER_ERROR` | LLM provider failed |
| 503 | `AI_PROVIDER_UNCONFIGURED` | Required AI env vars missing |

Sample files:

- `contracts/samples/course-advisor.request.json`
- `contracts/samples/course-advisor.response.json`

---

## 2. Academy Assistant (RAG)

Answers academy questions from approved knowledge. Uncertain questions are escalated instead of guessed.

### Request `POST /api/ai/academy-assistant`

```json
{
  "message": "What courses do you offer for beginners?",
  "language": "en",
  "conversationId": "optional-existing-id",
  "history": [
    {
      "role": "user",
      "content": "Assalam o Alaikum"
    },
    {
      "role": "assistant",
      "content": "Wa Alaikum Assalam. How can I help with Talento Academy?"
    }
  ]
}
```

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `message` | string | yes | Student question |
| `language` | `"en"` \| `"ur"` | no | Default `"en"` |
| `conversationId` | string | no | Continue a session |
| `history` | `{ role, content }[]` | no | Prior turns |

### Success response `200`

```json
{
  "success": true,
  "data": {
    "conversationId": "asst_01",
    "answer": "Talento Academy publishes beginner-friendly technology courses. Open the courses page for the current catalogue.",
    "language": "en",
    "grounded": true,
    "confidence": "high",
    "escalate": false,
    "sources": [
      {
        "sourceId": "faq-catalogue",
        "title": "Course catalogue FAQ",
        "sourceType": "faq",
        "excerpt": "Approved excerpt from academy knowledge",
        "url": "/courses"
      }
    ],
    "suggestedActions": [
      {
        "label": "Browse courses",
        "path": "/courses"
      },
      {
        "label": "Submit an inquiry",
        "path": "/inquiry"
      }
    ]
  }
}
```

Low-relevance / unknown question:

```json
{
  "success": true,
  "data": {
    "conversationId": "asst_02",
    "answer": "I do not have approved academy information for that question. Please submit an inquiry so the team can follow up.",
    "language": "en",
    "grounded": false,
    "confidence": "low",
    "escalate": true,
    "sources": [],
    "suggestedActions": [
      {
        "label": "Submit an inquiry",
        "path": "/inquiry"
      }
    ]
  }
}
```

### Error codes

| HTTP | Code | When |
| :--- | :--- | :--- |
| 400 | `AI_INVALID_REQUEST` | Missing `message` or invalid field types |
| 502 | `AI_PROVIDER_ERROR` | LLM, embeddings, or Pinecone failed |
| 503 | `AI_PROVIDER_UNCONFIGURED` | Required AI env vars missing |
| 503 | `AI_RETRIEVAL_UNAVAILABLE` | Knowledge index not ready |

Sample files:

- `contracts/samples/academy-assistant.request.json`
- `contracts/samples/academy-assistant.response.json`

---

## Unresolved items for the team

1. Final LLM provider and model name.
2. Final embedding provider and model name.
3. Pinecone index name and host for the academy knowledge base.
4. Whether Course Advisor and Academy Assistant stay public in the MVP.

Until those are confirmed, frontend and backend can still build against the JSON shapes above.
