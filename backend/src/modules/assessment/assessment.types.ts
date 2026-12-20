export type AssessmentDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface AssessmentGenerationInput {
  topic: string;
  difficulty: AssessmentDifficulty;
  questionCount: number;
}

export interface AssessmentOptionDTO {
  optionId: string;
  text: string;
}

export interface AssessmentQuestionDTO {
  questionId: string;
  prompt: string;
  options: AssessmentOptionDTO[];
  points: number;
}

export interface AssessmentGenerationDTO {
  assessmentId: string;
  questions: AssessmentQuestionDTO[];
}

/** Server-side answer key; never include this in a pre-submission DTO. */
export interface AssessmentAnswerKey {
  questionId: string;
  correctOptionId: string;
  explanation: string;
}

export interface GeneratedAssessmentQuestion {
  question: AssessmentQuestionDTO;
  answerKey: AssessmentAnswerKey;
}

export interface AssessmentAnswerInput {
  questionId: string;
  selectedOptionId: string;
}

export interface AssessmentSubmissionInput {
  assessmentId: string;
  answers: AssessmentAnswerInput[];
}

export interface AssessmentQuestionResultDTO {
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  pointsEarned: number;
  pointsPossible: number;
  correctOptionId: string;
  explanation: string;
}

export interface AssessmentResultDTO {
  assessmentId: string;
  questionResults: AssessmentQuestionResultDTO[];
  score: number;
  maximumScore: number;
  scorePercent: number;
}
