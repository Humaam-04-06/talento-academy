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
  module?: { _id?: string; title?: string } | string;
  timeLimitMinutes?: number;
  questionCount?: number;
  attemptStatus?: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' | 'CANCELLED';
  warningCount?: number;
  lastResult?: {
    score: number;
    totalPoints: number;
    percentage: number;
    passed: boolean;
    cancelled?: boolean;
  } | null;
  questions: QuizQuestion[];
  createdAt?: string;
}

export interface TeacherQuizResult {
  id: string;
  quizId: string;
  quizTitle: string;
  courseId?: string;
  courseTitle: string;
  batchId?: string;
  batchName?: string;
  studentName: string;
  studentEmail: string;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
}

export interface QuizSubmitResult {
  quizId: string;
  title: string;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  gradedBy?: string;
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

export function fetchTeacherQuizResults(token?: string | null) {
  return apiRequest<TeacherQuizResult[]>('/api/quizzes/results', { headers: authHeaders(token) });
}

export function fetchTeacherCourseModules(courseId: string, token?: string | null) {
  return apiRequest<Array<{ id: string; title: string; description?: string }>>(`/api/quizzes/modules/${courseId}`, {
    headers: authHeaders(token),
  });
}

export function createQuiz(
  payload: {
    courseId: string;
    moduleId: string;
    title: string;
    description?: string;
    difficulty: string;
    questionCount: number;
    timeLimitMinutes: number;
    isPublished?: boolean;
    questions?: Array<{ prompt: string; options: string[]; correctAnswer: string; points?: number }>;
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

export function startQuiz(quizId: string, token?: string | null) {
  return apiRequest<{
    attemptId: string;
    quizId: string;
    startedAt: string;
    timeLimitMinutes: number | null;
    remainingSeconds: number | null;
    warningCount: number;
  }>(`/api/quizzes/${quizId}/start`, {
    method: 'POST',
    headers: authHeaders(token),
  });
}

export function warnQuiz(quizId: string, token?: string | null) {
  return apiRequest<{ warningCount: number; cancelled: boolean; score?: number; totalPoints?: number; percentage?: number }>(
    `/api/quizzes/${quizId}/warning`,
    {
      method: 'POST',
      headers: authHeaders(token),
    }
  );
}

export function cancelQuiz(quizId: string, token?: string | null) {
  return apiRequest<{ cancelled: boolean; warningCount: number; score: number; totalPoints: number; percentage: number }>(
    `/api/quizzes/${quizId}/cancel`,
    {
      method: 'POST',
      headers: authHeaders(token),
    }
  );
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
