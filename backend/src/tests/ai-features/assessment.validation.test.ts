import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAssessmentService } from '../../modules/assessment/assessment.service';
import { parseGeneratedAssessmentOutput } from '../../modules/assessment/assessment.validation';
import type { GeneratedAssessmentQuestion } from '../../modules/assessment/assessment.types';
import { AppError } from '../../utils/apiResponse';

const generatedQuestion = {
  prompt: 'Which query returns matching rows from both tables?',
  options: [{ text: 'INNER JOIN' }, { text: 'LEFT JOIN' }, { text: 'CROSS JOIN' }],
  correctOptionIndex: 0,
  points: 2,
  explanation: 'An INNER JOIN returns rows with a match in both tables.',
};

function assertInvalidAiOutput(action: () => unknown): void {
  assert.throws(action, (error: unknown) =>
    error instanceof AppError &&
    error.statusCode === 502 &&
    error.code === 'ASSESSMENT_INVALID_AI_RESPONSE'
  );
}

test('parses valid generated questions and creates aligned server-side IDs and answer keys', () => {
  const generated = parseGeneratedAssessmentOutput(JSON.stringify({ questions: [generatedQuestion] }), 1);

  assert.equal(generated.length, 1);
  assert.ok(generated[0].question.questionId.length > 0);
  assert.equal(generated[0].question.prompt, generatedQuestion.prompt);
  assert.equal(generated[0].question.points, 2);
  assert.equal(generated[0].question.options.length, 3);
  assert.equal(new Set(generated[0].question.options.map(({ optionId }) => optionId)).size, 3);
  assert.equal(generated[0].answerKey.questionId, generated[0].question.questionId);
  assert.equal(
    generated[0].answerKey.correctOptionId,
    generated[0].question.options[generatedQuestion.correctOptionIndex].optionId
  );
});

test('rejects malformed JSON, missing fields, and incorrect question counts', () => {
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput('{', 1));
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({}), 1));
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({ questions: [{ prompt: 'Question' }] }), 1));
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({ questions: [] }), 1));
});

test('rejects invalid options, including too few, too many, blank, and duplicate text', () => {
  const invalidQuestions = [
    { ...generatedQuestion, options: [{ text: 'Only option' }] },
    { ...generatedQuestion, options: Array.from({ length: 11 }, (_, index) => ({ text: `Option ${index}` })) },
    { ...generatedQuestion, options: [{ text: '   ' }, { text: 'Another option' }] },
    { ...generatedQuestion, options: [{ text: 'Same' }, { text: ' same ' }] },
  ];

  for (const question of invalidQuestions) {
    assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({ questions: [question] }), 1));
  }
});

test('rejects invalid correct-option indices and invalid points', () => {
  for (const correctOptionIndex of [-1, 3, 0.5, '0']) {
    assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({
      questions: [{ ...generatedQuestion, correctOptionIndex }],
    }), 1));
  }
  for (const points of [0, -1, null, '2']) {
    assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({
      questions: [{ ...generatedQuestion, points }],
    }), 1));
  }
});

test('rejects empty or over-limit question text and explanations', () => {
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({
    questions: [{ ...generatedQuestion, prompt: ' ' }],
  }), 1));
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({
    questions: [{ ...generatedQuestion, prompt: 'x'.repeat(2001) }],
  }), 1));
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({
    questions: [{ ...generatedQuestion, explanation: '' }],
  }), 1));
  assertInvalidAiOutput(() => parseGeneratedAssessmentOutput(JSON.stringify({
    questions: [{ ...generatedQuestion, explanation: 'x'.repeat(3001) }],
  }), 1));
});

test('grades submissions from stored answer keys and handles incorrect and incomplete answers', async () => {
  const stored: GeneratedAssessmentQuestion[] = [
    {
      question: {
        questionId: 'question-1',
        prompt: 'First question',
        options: [
          { optionId: 'option-1-correct', text: 'Correct' },
          { optionId: 'option-1-wrong', text: 'Wrong' },
        ],
        points: 2,
      },
      answerKey: {
        questionId: 'question-1',
        correctOptionId: 'option-1-correct',
        explanation: 'First explanation',
      },
    },
    {
      question: {
        questionId: 'question-2',
        prompt: 'Second question',
        options: [
          { optionId: 'option-2-correct', text: 'Correct' },
          { optionId: 'option-2-wrong', text: 'Wrong' },
        ],
        points: 3,
      },
      answerKey: {
        questionId: 'question-2',
        correctOptionId: 'option-2-correct',
        explanation: 'Second explanation',
      },
    },
  ];
  const service = createAssessmentService({
    async save() {},
    async get(assessmentId) { return assessmentId === 'assessment-1' ? stored : null; },
  });

  const result = await service.evaluateAssessmentSubmission({
    assessmentId: 'assessment-1',
    answers: [
      { questionId: 'question-1', selectedOptionId: 'option-1-correct' },
      { questionId: 'question-2', selectedOptionId: 'option-2-wrong' },
    ],
  });

  assert.equal(result.questionResults[0].isCorrect, true);
  assert.equal(result.questionResults[0].pointsEarned, 2);
  assert.equal(result.questionResults[1].isCorrect, false);
  assert.equal(result.questionResults[1].pointsEarned, 0);
  assert.equal(result.score, 2);
  assert.equal(result.maximumScore, 5);
  assert.equal(result.scorePercent, 40);

  await assert.rejects(
    service.evaluateAssessmentSubmission({
      assessmentId: 'assessment-1',
      answers: [{ questionId: 'question-1', selectedOptionId: 'option-1-correct' }],
    }),
    (error: unknown) => error instanceof AppError && error.code === 'ASSESSMENT_INCOMPLETE_SUBMISSION'
  );
});

test('grading rejects duplicate questions and option IDs that do not belong to the question', async () => {
  const stored = parseGeneratedAssessmentOutput(JSON.stringify({ questions: [generatedQuestion] }), 1);
  const service = createAssessmentService({ async save() {}, async get() { return stored; } });
  const questionId = stored[0].question.questionId;

  await assert.rejects(
    service.evaluateAssessmentSubmission({
      assessmentId: 'assessment-1',
      answers: [
        { questionId, selectedOptionId: stored[0].answerKey.correctOptionId },
        { questionId, selectedOptionId: stored[0].answerKey.correctOptionId },
      ],
    }),
    (error: unknown) => error instanceof AppError && error.code === 'ASSESSMENT_INVALID_ANSWERS'
  );
  await assert.rejects(
    service.evaluateAssessmentSubmission({
      assessmentId: 'assessment-1',
      answers: [{ questionId, selectedOptionId: 'not-an-option' }],
    }),
    (error: unknown) => error instanceof AppError && error.code === 'ASSESSMENT_INVALID_OPTION'
  );
});
