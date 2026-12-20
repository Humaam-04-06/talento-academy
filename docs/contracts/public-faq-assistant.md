# Public FAQ Assistant Contract

**Owner:** Muhammad Khalid  
**Date:** 20 Dec 2026  
**Consumers:** Khushboo Alam (frontend widget later), Qamar Uz Zaman (public knowledge boundary)

## Endpoint

| Feature | Method | Path | Auth |
| :--- | :--- | :--- | :--- |
| Public FAQ Assistant | `POST` | `/api/ai/public-faq` | Public |

This is the only AI assistant intended for visitors who are not signed in. It must stay separate from student RAG retrieval.

## Rules

- Answer only from Admin-approved public academy knowledge: approved FAQ records, published/open courses, published workshops, and approved public mentor bios.
- A FAQ or mentor record is public only when it is marked approved or published (`isApproved`, `approved`, `isPublished`, or status `APPROVED`/`PUBLISHED`). Unapproved records are excluded.
- Do not accept `studentId` or `userId`.
- Do not query student profiles, admissions, grades, assignments, teacher private data, inquiries belonging to other people, or admin settings.
- If no approved public knowledge is available, return an honest ungrounded answer. Do not invent academy facts.

## Request

```json
{
  "message": "What courses do you offer for beginners?",
  "language": "en",
  "conversationId": "faq_01"
}
```

## Success response

```json
{
  "success": true,
  "data": {
    "conversationId": "faq_01",
    "answer": "Talento Academy publishes beginner-friendly technology courses. Open the courses page for the current catalogue.",
    "language": "en",
    "grounded": true,
    "sources": [
      {
        "sourceId": "faq:faq_id",
        "title": "Course catalogue FAQ",
        "sourceType": "faq",
        "excerpt": "Approved excerpt from academy knowledge",
        "url": "/inquiry"
      }
    ],
    "suggestedActions": [
      { "label": "Browse courses", "path": "/courses" },
      { "label": "Contact the academy", "path": "/inquiry" }
    ]
  }
}
```

## Error codes

`AI_PUBLIC_FAQ_INVALID_INPUT`, `AI_PUBLIC_FAQ_IDENTITY_REJECTED`, `AI_NOT_CONFIGURED`, `AI_PUBLIC_FAQ_INVALID_OUTPUT`, `AI_PROVIDER_TIMEOUT`.
