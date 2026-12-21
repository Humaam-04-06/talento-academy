import { randomUUID } from 'node:crypto';
import { AppError } from '../../utils/apiResponse';
import type {
  GeneratedInterviewQuestion,
  InterviewFeedbackDTO,
  InterviewQuestionDTO,
  InterviewQuestionEvaluationDTO,
} from './interview.types';

export interface InterviewEvaluationOutput {
  evaluations: InterviewQuestionEvaluationDTO[];
  feedback: InterviewFeedbackDTO;
  overallEvaluation: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function invalidAiResponse(): AppError {
  return new AppError('The AI returned an invalid interview response', 502, 'INTERVIEW_INVALID_AI_RESPONSE');
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    throw invalidAiResponse();
  }
}

/** Parse model-generated prompts and private rubrics, assigning IDs on the server. */
export function parseGeneratedInterviewQuestions(
  content: string,
  questionCount: number
): GeneratedInterviewQuestion[] {
  const parsed = parseJson(content);
  if (
    !Number.isInteger(questionCount) ||
    questionCount < 1 ||
    !isRecord(parsed) ||
    !Array.isArray(parsed.questions) ||
    parsed.questions.length !== questionCount
  ) {
    throw invalidAiResponse();
  }

  return parsed.questions.map((value: unknown): GeneratedInterviewQuestion => {
    if (
      !isRecord(value) ||
      !isNonEmptyText(value.prompt) ||
      !Array.isArray(value.evaluationCriteria) ||
      value.evaluationCriteria.length === 0
    ) {
      throw invalidAiResponse();
    }

    const question: InterviewQuestionDTO = {
      questionId: randomUUID(),
      prompt: value.prompt.trim(),
    };
    const evaluationCriteria = value.evaluationCriteria.map((criterion: unknown) => {
      if (
        !isRecord(criterion) ||
        !isNonEmptyText(criterion.name) ||
        !isNonEmptyText(criterion.description) ||
        typeof criterion.maximumScore !== 'number' ||
        !Number.isFinite(criterion.maximumScore) ||
        criterion.maximumScore <= 0
      ) {
        throw invalidAiResponse();
      }
      return {
        name: criterion.name.trim(),
        description: criterion.description.trim(),
        maximumScore: criterion.maximumScore,
      };
    });

    const maximumScore = evaluationCriteria.reduce((total, criterion) => total + criterion.maximumScore, 0);
    if (!Number.isFinite(maximumScore) || maximumScore <= 0) throw invalidAiResponse();

    return { question, evaluationCriteria };
  });
}

/** Validate feedback against the stored question set and its server-side rubric. */
export function parseInterviewEvaluationOutput(
  content: string,
  questions: GeneratedInterviewQuestion[]
): InterviewEvaluationOutput {
  const parsed = parseJson(content);
  if (
    !isRecord(parsed) ||
    !Array.isArray(parsed.questionEvaluations) ||
    !isRecord(parsed.feedback) ||
    !isNonEmptyText(parsed.overallEvaluation)
  ) {
    throw invalidAiResponse();
  }

  const maxScores = new Map(
    questions.map(({ question, evaluationCriteria }) => [
      question.questionId,
      evaluationCriteria.reduce((total, criterion) => total + criterion.maximumScore, 0),
    ])
  );
  const seen = new Set<string>();
  const evaluations = parsed.questionEvaluations.map((value: unknown): InterviewQuestionEvaluationDTO => {
    if (
      !isRecord(value) ||
      !isNonEmptyText(value.questionId) ||
      !isNonEmptyText(value.feedback) ||
      typeof value.score !== 'number' ||
      !Number.isFinite(value.score)
    ) {
      throw invalidAiResponse();
    }

    const questionId = value.questionId.trim();
    const maximumScore = maxScores.get(questionId);
    if (
      maximumScore === undefined ||
      !Number.isFinite(maximumScore) ||
      seen.has(questionId) ||
      value.score < 0 ||
      value.score > maximumScore
    ) {
      throw invalidAiResponse();
    }

    seen.add(questionId);
    return {
      questionId,
      score: value.score,
      maximumScore,
      feedback: value.feedback.trim(),
    };
  });

  if (seen.size !== questions.length || evaluations.length !== questions.length) {
    throw invalidAiResponse();
  }

  const stringList = (value: unknown): string[] => {
    if (!Array.isArray(value) || !value.every(isNonEmptyText)) throw invalidAiResponse();
    return value.map((entry: string) => entry.trim());
  };

  return {
    evaluations,
    feedback: {
      strengths: stringList(parsed.feedback.strengths),
      weaknesses: stringList(parsed.feedback.weaknesses),
      improvementSuggestions: stringList(parsed.feedback.improvementSuggestions),
    },
    overallEvaluation: parsed.overallEvaluation.trim(),
  };
}
