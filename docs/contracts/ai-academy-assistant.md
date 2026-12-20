# AI Academy Assistant Contract

**Owner:** Muhammad Khalid  
**Date:** 20 Dec 2026  
**Consumers:** Khushboo Alam (frontend), Qamar Uz Zaman (RAG alignment)

## Endpoint

| Feature | Method | Path | Auth |
| :--- | :--- | :--- | :--- |
| Personal Academy Assistant | `POST` | `/api/ai/academy-assistant` | Required authenticated **student** session |

This is the student-only personal assistant. It is separate from the public FAQ assistant.

## Rules

- Resolve the current student from the Bearer token only.
- Reject any client-supplied `studentId` or `userId`.
- Retrieve only that student's authorized context plus approved academy knowledge.
- Load enrollment, progress, assignment, quiz, and admission records only when they belong to the authenticated student id from the token.
- Do not retrieve another student's records, private teacher data, or admin settings.
- If those learning records are not present for this student, say that personal learning records are not available yet. Do not invent progress or grades.
- Pinecone metadata filters are an additional control later. They are not the only security boundary.

## Request

```json
{
  "message": "What should I study next in my current course?",
  "language": "en",
  "conversationId": "asst_01",
  "history": [
    { "role": "user", "content": "Assalam o Alaikum" }
  ]
}
```

## Success response

```json
{
  "success": true,
  "data": {
    "conversationId": "asst_01",
    "answer": "I can only use your authenticated student context and approved academy knowledge.",
    "language": "en",
    "grounded": true,
    "confidence": "medium",
    "escalate": false,
    "sources": [
      {
        "sourceId": "course:course_id_from_catalog",
        "title": "Published course title from academy data",
        "sourceType": "course",
        "excerpt": "Approved excerpt from academy knowledge",
        "url": "/courses/course_id_from_catalog"
      }
    ],
    "suggestedActions": [
      { "label": "Browse courses", "path": "/courses" },
      { "label": "Open my dashboard", "path": "/dashboard" }
    ]
  }
}
```

## Error codes

`AUTH_REQUIRED`, `AUTH_INVALID_TOKEN`, `AI_ASSISTANT_STUDENT_ONLY`, `AI_CLIENT_IDENTITY_REJECTED`, `AI_ASSISTANT_INVALID_INPUT`, `AI_NOT_CONFIGURED`, `AI_ASSISTANT_INVALID_OUTPUT`.
