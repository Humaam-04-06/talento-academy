import { randomUUID } from 'node:crypto';
import { generateChatCompletion } from '../../integrations/llm.client';
import { AppError } from '../../utils/apiResponse';
import { parseGeneratedAssessmentOutput } from './assessment.validation';
import type {
  AssessmentGenerationDTO,
  AssessmentGenerationInput,
  AssessmentResultDTO,
  AssessmentSubmissionInput,
  GeneratedAssessmentQuestion,
} from './assessment.types';

/**
 * Persistence boundary only. Persistence, expiry, attempt ownership, and
 * authenticated user-scoped authorization remain integration requirements;
 * user identity is not represented by the current public contracts.
 */
export interface AssessmentStore {
  save(assessmentId: string, questions: GeneratedAssessmentQuestion[]): Promise<void>;
  get(assessmentId: string): Promise<GeneratedAssessmentQuestion[] | null>;
}

interface AssessmentService {
  generateAssessment(input: AssessmentGenerationInput): Promise<AssessmentGenerationDTO>;
  evaluateAssessmentSubmission(input: AssessmentSubmissionInput): Promise<AssessmentResultDTO>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateGenerationInput(input: AssessmentGenerationInput): void {
  if (!isText(input.topic) || input.topic.trim().length > 300) {
    throw new AppError('Assessment topic must contain 1 to 300 characters', 400, 'ASSESSMENT_INVALID_INPUT');
  }
  if (!['beginner', 'intermediate', 'advanced'].includes(input.difficulty)) {
    throw new AppError('Assessment difficulty is invalid', 400, 'ASSESSMENT_INVALID_INPUT');
  }
  if (!Number.isInteger(input.questionCount) || input.questionCount < 1 || input.questionCount > 20) {
    throw new AppError('Assessment question count must be an integer from 1 to 20', 400, 'ASSESSMENT_INVALID_INPUT');
  }
}

/**
 * Requires server-side storage so submissions can resolve to the original,
 * private answer keys. No persistence adapter is provided by this module.
 */
export function createAssessmentService(store: AssessmentStore): AssessmentService {
  return {
    async generateAssessment(input): Promise<AssessmentGenerationDTO> {
      validateGenerationInput(input);
      const completion = await generateChatCompletion({
        messages: [
          {
            role: 'system',
            content: 'Generate multiple-choice assessment questions as JSON only: {"questions":[{"prompt":"...","options":[{"text":"..."},{"text":"..."}],"correctOptionIndex":0,"points":1,"explanation":"..."}]}. Include exactly the requested number. correctOptionIndex is zero-based. Make one option clearly correct and keep explanations in the private generation data.',
          },
          { role: 'user', content: JSON.stringify(input) },
        ],
        temperature: 0.2,
        maxTokens: Math.max(900, input.questionCount * 400),
      });
      const generated = parseGeneratedAssessmentOutput(completion.content, input.questionCount);
      const assessmentId = randomUUID();
      await store.save(assessmentId, generated);
      return {
        assessmentId,
        questions: generated.map(({ question }) => question),
      };
    },

    async evaluateAssessmentSubmission(input): Promise<AssessmentResultDTO> {
      if (!isText(input.assessmentId) || !Array.isArray(input.answers)) {
        throw new AppError('Assessment submission input is invalid', 400, 'ASSESSMENT_INVALID_ANSWERS');
      }
      const generated = await store.get(input.assessmentId);
      if (!generated) throw new AppError('Assessment was not found', 404, 'ASSESSMENT_NOT_FOUND');

      const questionById = new Map(generated.map((item) => [item.question.questionId, item]));
      const seen = new Set<string>();
      const questionResults = input.answers.map((answerValue: unknown) => {
        if (!isRecord(answerValue) || !isText(answerValue.questionId) || !isText(answerValue.selectedOptionId)) {
          throw new AppError('Submitted answers must contain a question ID and selected option ID', 400, 'ASSESSMENT_INVALID_ANSWERS');
        }
        const questionId = answerValue.questionId;
        const selectedOptionId = answerValue.selectedOptionId;
        const item = questionById.get(questionId);
        if (!item || seen.has(questionId)) {
          throw new AppError('Submitted answers do not match the generated assessment', 400, 'ASSESSMENT_INVALID_ANSWERS');
        }
        if (!item.question.options.some((option) => option.optionId === selectedOptionId)) {
          throw new AppError('Submitted option does not belong to its question', 400, 'ASSESSMENT_INVALID_OPTION');
        }
        seen.add(questionId);
        const isCorrect = selectedOptionId === item.answerKey.correctOptionId;
        return {
          questionId,
          selectedOptionId,
          isCorrect,
          pointsEarned: isCorrect ? item.question.points : 0,
          pointsPossible: item.question.points,
          correctOptionId: item.answerKey.correctOptionId,
          explanation: item.answerKey.explanation,
        };
      });
      if (questionResults.length === 0) {
        throw new AppError('At least one answer is required', 400, 'ASSESSMENT_EMPTY_SUBMISSION');
      }
      if (questionResults.length !== generated.length) {
        throw new AppError('An answer is required for every assessment question', 400, 'ASSESSMENT_INCOMPLETE_SUBMISSION');
      }
      const score = questionResults.reduce((total, result) => total + result.pointsEarned, 0);
      const maximumScore = questionResults.reduce((total, result) => total + result.pointsPossible, 0);
      return {
        assessmentId: input.assessmentId,
        questionResults,
        score,
        maximumScore,
        scorePercent: maximumScore === 0 ? 0 : (score / maximumScore) * 100,
      };
    },
  };
}
