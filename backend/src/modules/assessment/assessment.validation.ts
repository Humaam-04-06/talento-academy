import { randomUUID } from 'node:crypto';
import { AppError } from '../../utils/apiResponse';
import type {
  AssessmentAnswerKey,
  AssessmentQuestionDTO,
  GeneratedAssessmentQuestion,
} from './assessment.types';

const MAX_QUESTION_COUNT = 20;
const MAX_PROMPT_CHARACTERS = 2000;
const MIN_OPTION_COUNT = 2;
const MAX_OPTION_COUNT = 10;
const MAX_OPTION_CHARACTERS = 500;
const MAX_EXPLANATION_CHARACTERS = 3000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function invalidAiResponse(): AppError {
  return new AppError('The AI returned an invalid assessment response', 502, 'ASSESSMENT_INVALID_AI_RESPONSE');
}

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    throw invalidAiResponse();
  }
}

/** Parse AI-authored content and create all question/option IDs on the server. */
export function parseGeneratedAssessmentOutput(
  content: string,
  questionCount: number
): GeneratedAssessmentQuestion[] {
  const parsed = parseJson(content);
  if (
    !Number.isInteger(questionCount) ||
    questionCount < 1 ||
    questionCount > MAX_QUESTION_COUNT ||
    !isRecord(parsed) ||
    !Array.isArray(parsed.questions) ||
    parsed.questions.length !== questionCount
  ) {
    throw invalidAiResponse();
  }

  return parsed.questions.map((value: unknown): GeneratedAssessmentQuestion => {
    if (
      !isRecord(value) ||
      !isNonEmptyText(value.prompt) ||
      value.prompt.trim().length > MAX_PROMPT_CHARACTERS ||
      !Array.isArray(value.options) ||
      value.options.length < MIN_OPTION_COUNT ||
      value.options.length > MAX_OPTION_COUNT ||
      typeof value.correctOptionIndex !== 'number' ||
      !Number.isInteger(value.correctOptionIndex) ||
      !isNonEmptyText(value.explanation) ||
      value.explanation.trim().length > MAX_EXPLANATION_CHARACTERS ||
      typeof value.points !== 'number' ||
      !Number.isFinite(value.points) ||
      value.points <= 0
    ) {
      throw invalidAiResponse();
    }

    const options = value.options.map((option: unknown) => {
      if (
        !isRecord(option) ||
        !isNonEmptyText(option.text) ||
        option.text.trim().length > MAX_OPTION_CHARACTERS
      ) {
        throw invalidAiResponse();
      }
      return { optionId: randomUUID(), text: option.text.trim() };
    });

    const distinctOptions = new Set(options.map(({ text }) => text.toLocaleLowerCase()));
    if (
      distinctOptions.size !== options.length ||
      value.correctOptionIndex < 0 ||
      value.correctOptionIndex >= options.length
    ) {
      throw invalidAiResponse();
    }

    const questionId = randomUUID();
    const question: AssessmentQuestionDTO = {
      questionId,
      prompt: value.prompt.trim(),
      options,
      points: value.points,
    };
    const answerKey: AssessmentAnswerKey = {
      questionId,
      correctOptionId: options[value.correctOptionIndex].optionId,
      explanation: value.explanation.trim(),
    };

    return { question, answerKey };
  });
}
