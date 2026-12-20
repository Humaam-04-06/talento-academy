import { randomUUID } from 'node:crypto';
import { AppError } from '../../utils/apiResponse';
import type {
  AssessmentAnswerKey,
  AssessmentDifficulty,
  AssessmentOptionDTO,
} from './assessment.types';

export const QUIZ_QUESTION_TYPES = ['multiple_choice'] as const;
export type QuizQuestionType = (typeof QUIZ_QUESTION_TYPES)[number];
export type QuizDraftStatus = 'draft';

export interface QuizGenerationInput {
  courseId: string;
  moduleId: string;
  topic?: string;
  learningMaterials?: string[];
  questionCount: number;
  difficulty: AssessmentDifficulty;
  questionTypes: QuizQuestionType[];
}

export interface QuizQuestionDTO {
  questionId: string;
  questionType: QuizQuestionType;
  prompt: string;
  options: AssessmentOptionDTO[];
  points: number;
}

export interface GeneratedQuizDraft {
  courseId: string;
  moduleId: string;
  status: QuizDraftStatus;
  questions: QuizQuestionDTO[];
  /** Private answer data; never include this property in a student-facing response. */
  answerKeys: AssessmentAnswerKey[];
}

const MAX_IDENTIFIER_CHARACTERS = 200;
const MAX_TOPIC_CHARACTERS = 300;
const MAX_QUESTION_COUNT = 20;
const MAX_MATERIAL_COUNT = 10;
const MAX_MATERIAL_CHARACTERS = 12000;
const MAX_TOTAL_MATERIAL_CHARACTERS = 50000;
const MAX_PROMPT_CHARACTERS = 2000;
const MAX_OPTION_COUNT = 10;
const MAX_OPTION_CHARACTERS = 500;
const MAX_EXPLANATION_CHARACTERS = 3000;

function invalidInput(message: string): AppError {
  return new AppError(message, 400, 'ASSESSMENT_INVALID_INPUT');
}

function invalidAiResponse(): AppError {
  return new AppError('The AI returned an invalid quiz draft', 502, 'ASSESSMENT_INVALID_AI_RESPONSE');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isDifficulty(value: unknown): value is AssessmentDifficulty {
  return value === 'beginner' || value === 'intermediate' || value === 'advanced';
}

function isQuestionType(value: unknown): value is QuizQuestionType {
  return typeof value === 'string' && (QUIZ_QUESTION_TYPES as readonly string[]).includes(value);
}

export function parseQuizGenerationInput(value: unknown): QuizGenerationInput {
  if (!isRecord(value)) throw invalidInput('Quiz generation input must be an object');

  const { courseId, moduleId, topic, learningMaterials, questionCount, difficulty, questionTypes } = value;
  if (
    !isNonEmptyText(courseId) || courseId.trim().length > MAX_IDENTIFIER_CHARACTERS ||
    !isNonEmptyText(moduleId) || moduleId.trim().length > MAX_IDENTIFIER_CHARACTERS
  ) {
    throw invalidInput('Course and module IDs are required');
  }
  if (topic !== undefined && (!isNonEmptyText(topic) || topic.trim().length > MAX_TOPIC_CHARACTERS)) {
    throw invalidInput(`Topic must contain 1 to ${MAX_TOPIC_CHARACTERS} characters when supplied`);
  }
  if (!Number.isInteger(questionCount) || (questionCount as number) < 1 || (questionCount as number) > MAX_QUESTION_COUNT) {
    throw invalidInput(`Question count must be an integer from 1 to ${MAX_QUESTION_COUNT}`);
  }
  if (!isDifficulty(difficulty)) throw invalidInput('Assessment difficulty is invalid');
  if (
    !Array.isArray(questionTypes) ||
    questionTypes.length === 0 ||
    !questionTypes.every(isQuestionType) ||
    new Set(questionTypes).size !== questionTypes.length
  ) {
    throw invalidInput('At least one supported, unique question type is required');
  }

  let normalizedMaterials: string[] | undefined;
  if (learningMaterials !== undefined) {
    if (
      !Array.isArray(learningMaterials) ||
      learningMaterials.length === 0 ||
      learningMaterials.length > MAX_MATERIAL_COUNT ||
      !learningMaterials.every((material) =>
        isNonEmptyText(material) && material.trim().length <= MAX_MATERIAL_CHARACTERS
      )
    ) {
      throw invalidInput('Learning materials must be non-empty text entries within the supported limits');
    }
    normalizedMaterials = learningMaterials.map((material: string) => material.trim());
    const totalLength = normalizedMaterials.reduce((total, material) => total + material.length, 0);
    if (totalLength > MAX_TOTAL_MATERIAL_CHARACTERS) {
      throw invalidInput(`Combined learning materials cannot exceed ${MAX_TOTAL_MATERIAL_CHARACTERS} characters`);
    }
  }

  if (topic === undefined && normalizedMaterials === undefined) {
    throw invalidInput('Provide a topic or supplied learning materials for grounded quiz generation');
  }

  return {
    courseId: courseId.trim(),
    moduleId: moduleId.trim(),
    ...(topic === undefined ? {} : { topic: topic.trim() }),
    ...(normalizedMaterials === undefined ? {} : { learningMaterials: normalizedMaterials }),
    questionCount: questionCount as number,
    difficulty,
    questionTypes: [...questionTypes],
  };
}

export function parseGeneratedQuizQuestions(
  value: unknown,
  questionCount: number
): Pick<GeneratedQuizDraft, 'questions' | 'answerKeys'> {
  if (!isRecord(value) || !Array.isArray(value.questions) || value.questions.length !== questionCount) {
    throw invalidAiResponse();
  }

  const questions: QuizQuestionDTO[] = [];
  const answerKeys: AssessmentAnswerKey[] = [];
  for (const generatedValue of value.questions as unknown[]) {
    if (
      !isRecord(generatedValue) ||
      !isNonEmptyText(generatedValue.prompt) ||
      generatedValue.prompt.trim().length > MAX_PROMPT_CHARACTERS ||
      !Array.isArray(generatedValue.options) ||
      generatedValue.options.length < 2 ||
      generatedValue.options.length > MAX_OPTION_COUNT ||
      typeof generatedValue.correctOptionIndex !== 'number' ||
      !Number.isInteger(generatedValue.correctOptionIndex) ||
      !isNonEmptyText(generatedValue.explanation) ||
      generatedValue.explanation.trim().length > MAX_EXPLANATION_CHARACTERS ||
      typeof generatedValue.points !== 'number' ||
      !Number.isFinite(generatedValue.points) ||
      generatedValue.points <= 0
    ) {
      throw invalidAiResponse();
    }

    const options = generatedValue.options.map((optionValue: unknown): AssessmentOptionDTO => {
      if (
        !isRecord(optionValue) ||
        !isNonEmptyText(optionValue.text) ||
        optionValue.text.trim().length > MAX_OPTION_CHARACTERS
      ) {
        throw invalidAiResponse();
      }
      return { optionId: randomUUID(), text: optionValue.text.trim() };
    });
    const distinctOptions = new Set(options.map(({ text }) => text.toLocaleLowerCase()));
    if (
      distinctOptions.size !== options.length ||
      generatedValue.correctOptionIndex < 0 ||
      generatedValue.correctOptionIndex >= options.length
    ) {
      throw invalidAiResponse();
    }

    const questionId = randomUUID();
    questions.push({
      questionId,
      questionType: 'multiple_choice',
      prompt: generatedValue.prompt.trim(),
      options,
      points: generatedValue.points,
    });
    answerKeys.push({
      questionId,
      correctOptionId: options[generatedValue.correctOptionIndex].optionId,
      explanation: generatedValue.explanation.trim(),
    });
  }

  return { questions, answerKeys };
}
