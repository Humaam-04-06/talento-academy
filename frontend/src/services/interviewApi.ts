import { apiRequest, authHeaders } from '@/services/api';

export interface InterviewTurn {
  role: 'assistant' | 'student';
  content: string;
  kind?: string;
  questionNumber?: number;
}

export interface InterviewSessionRecord {
  id: string;
  interviewType: 'technical' | 'behavioral' | 'mixed';
  role: string;
  difficulty: string;
  language: 'en' | 'ur';
  status: 'IN_PROGRESS' | 'COMPLETED';
  questionCount: number;
  answeredCount: number;
  currentQuestion: string;
  turns: InterviewTurn[];
  answers: Array<{
    questionNumber: number;
    question: string;
    answer: string;
    quality?: string;
    feedback?: string;
  }>;
  result?: {
    totalScore: number;
    maximumScore: number;
    overallEvaluation: string;
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    practiceAreas: string[];
    weakAnswers: Array<{ question: string; answer: string; feedback: string }>;
  };
  createdAt?: string;
}

function normalizeSession(item: InterviewSessionRecord & { _id?: string }): InterviewSessionRecord {
  return { ...item, id: item.id ?? item._id ?? '' };
}

export async function startInterviewSession(
  payload: {
    interviewType: string;
    role: string;
    difficulty: string;
    language?: string;
  },
  token?: string | null
) {
  const session = await apiRequest<InterviewSessionRecord & { _id?: string }>('/api/ai/mock-interview/sessions', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return normalizeSession(session);
}

export async function sendInterviewTurn(sessionId: string, message: string, token?: string | null) {
  const session = await apiRequest<InterviewSessionRecord & { _id?: string }>(
    `/api/ai/mock-interview/sessions/${sessionId}/turns`,
    {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ message }),
    }
  );
  return normalizeSession(session);
}

export async function fetchInterviewSessions(token?: string | null) {
  const data = await apiRequest<Array<InterviewSessionRecord & { _id?: string }>>('/api/ai/mock-interview/sessions', {
    headers: authHeaders(token),
  });
  return data.map(normalizeSession);
}

export async function fetchInterviewSession(sessionId: string, token?: string | null) {
  const session = await apiRequest<InterviewSessionRecord & { _id?: string }>(
    `/api/ai/mock-interview/sessions/${sessionId}`,
    { headers: authHeaders(token) }
  );
  return normalizeSession(session);
}
