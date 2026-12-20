import { randomUUID } from 'node:crypto';
import { generateChatCompletion } from '../../integrations/llm.client';
import { AppError } from '../../utils/apiResponse';
import type {
  AssessmentGenerationDTO,
  AssessmentGenerationInput,
  AssessmentQuestionDTO,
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

function invalidAiResponse(): AppError {
  return new AppError('The AI returned an invalid assessment response', 502, 'ASSESSMENT_INVALID_AI_RESPONSE');
}

function parseGeneratedQuestions(content: string, questionCount: number): GeneratedAssessmentQuestion[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw invalidAiResponse();
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.questions) || parsed.questions.length !== questionCount) {
    throw invalidAiResponse();
  }

  return parsed.questions.map((value: unknown) => {
    if (!isRecord(value) || !isText(value.prompt) || value.prompt.trim().length > 2000 || !Array.isArray(value.options) || value.options.length < 2 || value.options.length > 10 || typeof value.correctOptionIndex !== 'number' || !Number.isInteger(value.correctOptionIndex) || !isText(value.explanation) || value.explanation.trim().length > 3000) {
      throw invalidAiResponse();
    }
    if (typeof value.points !== 'number' || !Number.isFinite(value.points) || value.points <= 0) {
      throw invalidAiResponse();
    }
    const options = value.options.map((option: unknown) => {
      if (!isRecord(option) || !isText(option.text) || option.text.trim().length > 500) throw invalidAiResponse();
      return { optionId: randomUUID(), text: option.text.trim() };
    });
    const distinctOptions = new Set(options.map(({ text }) => text.toLocaleLowerCase()));
    if (distinctOptions.size !== options.length) throw invalidAiResponse();
    if (value.correctOptionIndex < 0 || value.correctOptionIndex >= options.length) throw invalidAiResponse();
    const question: AssessmentQuestionDTO = {
      questionId: randomUUID(),
      prompt: value.prompt.trim(),
      options,
      points: value.points,
    };
    return {
      question,
      answerKey: {
        questionId: question.questionId,
        correctOptionId: options[value.correctOptionIndex].optionId,
        explanation: value.explanation.trim(),
      },
    };
  });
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
      const generated = parseGeneratedQuestions(completion.content, input.questionCount);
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
