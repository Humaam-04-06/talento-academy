export type InterviewDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface InterviewQuestionGenerationInput {
  topic: string;
  difficulty: InterviewDifficulty;
  questionCount: number;
}

export interface InterviewQuestionDTO {
  questionId: string;
  prompt: string;
}

export interface InterviewQuestionGenerationDTO {
  interviewId: string;
  questions: InterviewQuestionDTO[];
}

export interface InterviewAnswerInput {
  questionId: string;
  answer: string;
}

export interface InterviewEvaluationInput {
  interviewId: string;
  answers: InterviewAnswerInput[];
}

export interface InterviewEvaluationCriterion {
  name: string;
  description: string;
  maximumScore: number;
}

/** Server-side question data; evaluation criteria are not part of the student DTO. */
export interface GeneratedInterviewQuestion {
  question: InterviewQuestionDTO;
  evaluationCriteria: InterviewEvaluationCriterion[];
}

export interface InterviewQuestionEvaluationDTO {
  questionId: string;
  score: number;
  maximumScore: number;
  feedback: string;
}

export interface InterviewFeedbackDTO {
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
}

export interface InterviewEvaluationDTO {
  interviewId: string;
  questionEvaluations: InterviewQuestionEvaluationDTO[];
  totalScore: number;
  maximumScore: number;
  feedback: InterviewFeedbackDTO;
  overallEvaluation: string;
}
