import { apiRequest, authHeaders } from '@/services/api';

export interface QuizQuestion {
  id: string;
  prompt: string;
  type: string;
  options: string[];
  points: number;
  correctAnswer?: string;
}

export interface QuizRecord {
  id: string;
  title: string;
  description?: string;
  difficulty?: string;
  isPublished?: boolean;
  passingScorePercent?: number;
  course?: { _id?: string; title?: string } | string;
  questions: QuizQuestion[];
}

export interface QuizSubmitResult {
  quizId: string;
  title: string;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  questionResults: Array<{
    questionId: string;
    prompt: string;
    selectedAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    pointsEarned: number;
    pointsPossible: number;
  }>;
}

export function fetchQuizzes(token?: string | null) {
  return apiRequest<QuizRecord[]>('/api/quizzes', { headers: authHeaders(token) });
}

export function fetchQuiz(quizId: string, token?: string | null) {
  return apiRequest<QuizRecord>(`/api/quizzes/${quizId}`, { headers: authHeaders(token) });
}

export function createQuiz(
  payload: {
    courseId: string;
    title: string;
    description?: string;
    isPublished?: boolean;
    questions: Array<{ prompt: string; options: string[]; correctAnswer: string; points?: number }>;
  },
  token?: string | null
) {
  return apiRequest<QuizRecord>('/api/quizzes', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function updateQuiz(quizId: string, payload: Record<string, unknown>, token?: string | null) {
  return apiRequest<QuizRecord>(`/api/quizzes/${quizId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function submitQuiz(
  quizId: string,
  answers: Array<{ questionId: string; answer: string }>,
  token?: string | null
) {
  return apiRequest<QuizSubmitResult>(`/api/quizzes/${quizId}/submit`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ answers }),
  });
}

export function generatePracticeAssessment(
  payload: { topic: string; difficulty: string; questionCount: number },
  token?: string | null
) {
  return apiRequest<{
    assessmentId: string;
    questions: Array<{ questionId: string; prompt: string; options: Array<{ optionId: string; text: string }>; points: number }>;
  }>('/api/ai/assessment', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function submitPracticeAssessment(
  payload: { assessmentId: string; answers: Array<{ questionId: string; selectedOptionId: string }> },
  token?: string | null
) {
  return apiRequest<{
    score: number;
    maximumScore: number;
    scorePercent: number;
    questionResults: Array<{ questionId: string; isCorrect: boolean; explanation: string; correctOptionId: string }>;
  }>('/api/ai/assessment/submit', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function startMockInterview(
  payload: { topic: string; difficulty: string; questionCount: number },
  token?: string | null
) {
  return apiRequest<{ interviewId: string; questions: Array<{ questionId: string; prompt: string }> }>(
    '/api/ai/mock-interview/questions',
    {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }
  );
}

export function evaluateMockInterview(
  payload: { interviewId: string; answers: Array<{ questionId: string; answer: string }> },
  token?: string | null
) {
  return apiRequest<{
    totalScore: number;
    maximumScore: number;
    overallEvaluation: string;
    feedback: { strengths: string[]; weaknesses: string[]; improvementSuggestions: string[] };
    questionEvaluations: Array<{ questionId: string; score: number; maximumScore: number; feedback: string }>;
  }>('/api/ai/mock-interview/evaluate', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}
