import type { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import type { InterviewService } from './interview.service';
import type {
  InterviewAnswerInput,
  InterviewDifficulty,
  InterviewEvaluationInput,
  InterviewQuestionGenerationInput,
} from './interview.types';

const MAX_TOPIC_CHARACTERS = 300;
const MAX_QUESTION_COUNT = 20;
const MAX_ANSWER_CHARACTERS = 12000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isInterviewDifficulty(value: unknown): value is InterviewDifficulty {
  return value === 'beginner' || value === 'intermediate' || value === 'advanced';
}

function parseGenerationInput(body: unknown): InterviewQuestionGenerationInput {
  if (!isRecord(body)) {
    throw new AppError('A valid interview question generation request is required', 400, 'VALIDATION_ERROR');
  }

  const { topic, difficulty, questionCount } = body;
  if (
    !isNonEmptyString(topic) ||
    topic.trim().length > MAX_TOPIC_CHARACTERS ||
    !isInterviewDifficulty(difficulty) ||
    typeof questionCount !== 'number' ||
    !Number.isInteger(questionCount) ||
    questionCount < 1 ||
    questionCount > MAX_QUESTION_COUNT
  ) {
    throw new AppError(
      `Topic, difficulty, and questionCount (1 to ${MAX_QUESTION_COUNT}) are required`,
      400,
      'VALIDATION_ERROR'
    );
  }

  return { topic: topic.trim(), difficulty, questionCount };
}

function parseEvaluationInput(body: unknown): InterviewEvaluationInput {
  if (!isRecord(body)) {
    throw new AppError('A valid interview evaluation request is required', 400, 'VALIDATION_ERROR');
  }

  const { interviewId, answers } = body;
  if (!isNonEmptyString(interviewId) || !Array.isArray(answers) || answers.length === 0) {
    throw new AppError(
      'A non-empty interviewId and answers array are required',
      400,
      'VALIDATION_ERROR'
    );
  }

  const seenQuestionIds = new Set<string>();
  const parsedAnswers: InterviewAnswerInput[] = [];
  for (const value of answers as unknown[]) {
    if (
      !isRecord(value) ||
      !isNonEmptyString(value.questionId) ||
      !isNonEmptyString(value.answer) ||
      value.answer.length > MAX_ANSWER_CHARACTERS
    ) {
      throw new AppError(
        `Each answer requires a questionId and non-empty answer up to ${MAX_ANSWER_CHARACTERS} characters`,
        400,
        'VALIDATION_ERROR'
      );
    }

    const questionId = value.questionId.trim();
    if (seenQuestionIds.has(questionId)) {
      throw new AppError('Answer question IDs must be unique', 400, 'VALIDATION_ERROR');
    }
    seenQuestionIds.add(questionId);
    parsedAnswers.push({ questionId, answer: value.answer.trim() });
  }

  return { interviewId: interviewId.trim(), answers: parsedAnswers };
}

function handleError(res: Response, error: unknown, operation: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }

  console.error(`[interview.${operation}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export function createInterviewController(service: InterviewService) {
  return {
    async generateQuestions(req: Request, res: Response): Promise<Response> {
      try {
        const input = parseGenerationInput(req.body);
        const result = await service.generateInterviewQuestions(input);
        return sendSuccess(res, 200, result);
      } catch (error) {
        return handleError(res, error, 'generateQuestions');
      }
    },

    async evaluateAnswers(req: Request, res: Response): Promise<Response> {
      try {
        const input = parseEvaluationInput(req.body);
        const result = await service.evaluateInterviewAnswers(input);
        return sendSuccess(res, 200, result);
      } catch (error) {
        return handleError(res, error, 'evaluateAnswers');
      }
    },
  };
}
