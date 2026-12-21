import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppError } from '../../utils/apiResponse';
import {
  parseGeneratedInterviewQuestions,
  parseInterviewEvaluationOutput,
} from '../../modules/interview/interview.validation';
import type { GeneratedInterviewQuestion } from '../../modules/interview/interview.types';

const generatedQuestion = {
  prompt: 'Explain how a SQL INNER JOIN works.',
  evaluationCriteria: [
    { name: 'Concept', description: 'Explains matching rows.', maximumScore: 2 },
    { name: 'Example', description: 'Gives a relevant example.', maximumScore: 3 },
  ],
};

function assertInvalidAiOutput(action: () => unknown): void {
  assert.throws(action, (error: unknown) =>
    error instanceof AppError &&
    error.statusCode === 502 &&
    error.code === 'INTERVIEW_INVALID_AI_RESPONSE'
  );
}

function parseOneQuestion(): GeneratedInterviewQuestion[] {
  return parseGeneratedInterviewQuestions(JSON.stringify({ questions: [generatedQuestion] }), 1);
}

function validEvaluation(questionId: string) {
  return {
    questionEvaluations: [
      { questionId, score: 4, feedback: 'Good explanation with an example.' },
    ],
    feedback: {
      strengths: ['Clear explanation'],
      weaknesses: ['Could mention duplicate matches'],
      improvementSuggestions: ['Add a small table example'],
    },
    overallEvaluation: 'A good response.',
  };
}

test('parses generated questions, assigns server-side IDs, and retains private criteria', () => {
  const questions = parseOneQuestion();

  assert.equal(questions.length, 1);
  assert.ok(questions[0].question.questionId.length > 0);
  assert.equal(questions[0].question.prompt, generatedQuestion.prompt);
  assert.deepEqual(questions[0].evaluationCriteria, generatedQuestion.evaluationCriteria);
});

test('rejects malformed generated-question JSON and missing fields', () => {
  assertInvalidAiOutput(() => parseGeneratedInterviewQuestions('{', 1));
  assertInvalidAiOutput(() => parseGeneratedInterviewQuestions(JSON.stringify({}), 1));
  assertInvalidAiOutput(() => parseGeneratedInterviewQuestions(JSON.stringify({ questions: [{ evaluationCriteria: [] }] }), 1));
});

test('rejects invalid question text and rubric criteria', () => {
  const invalidQuestions = [
    { ...generatedQuestion, prompt: '  ' },
    { ...generatedQuestion, evaluationCriteria: [] },
    { ...generatedQuestion, evaluationCriteria: [{ name: '', description: 'Valid description', maximumScore: 1 }] },
    { ...generatedQuestion, evaluationCriteria: [{ name: 'Criterion', description: ' ', maximumScore: 1 }] },
    { ...generatedQuestion, evaluationCriteria: [{ name: 'Criterion', description: 'Valid description', maximumScore: 0 }] },
    { ...generatedQuestion, evaluationCriteria: [{ name: 'Criterion', description: 'Valid description', maximumScore: Number.POSITIVE_INFINITY }] },
  ];

  for (const question of invalidQuestions) {
    assertInvalidAiOutput(() => parseGeneratedInterviewQuestions(JSON.stringify({ questions: [question] }), 1));
  }
});

test('parses evaluation feedback when every stored question is covered within rubric bounds', () => {
  const [question] = parseOneQuestion();
  const parsed = parseInterviewEvaluationOutput(
    JSON.stringify(validEvaluation(question.question.questionId)),
    [question]
  );

  assert.deepEqual(parsed.evaluations, [{
    questionId: question.question.questionId,
    score: 4,
    maximumScore: 5,
    feedback: 'Good explanation with an example.',
  }]);
  assert.deepEqual(parsed.feedback.strengths, ['Clear explanation']);
  assert.equal(parsed.overallEvaluation, 'A good response.');
});

test('rejects malformed evaluation JSON and missing feedback fields', () => {
  const questions = parseOneQuestion();
  assertInvalidAiOutput(() => parseInterviewEvaluationOutput('{', questions));
  assertInvalidAiOutput(() => parseInterviewEvaluationOutput(JSON.stringify({ questionEvaluations: [] }), questions));
});

test('rejects missing, duplicate, or unknown question evaluation coverage', () => {
  const questions = parseOneQuestion();
  const questionId = questions[0].question.questionId;
  assertInvalidAiOutput(() => parseInterviewEvaluationOutput(JSON.stringify({
    ...validEvaluation(questionId),
    questionEvaluations: [],
  }), questions));
  assertInvalidAiOutput(() => parseInterviewEvaluationOutput(JSON.stringify({
    ...validEvaluation(questionId),
    questionEvaluations: [validEvaluation('unknown-question').questionEvaluations[0]],
  }), questions));
  assertInvalidAiOutput(() => parseInterviewEvaluationOutput(JSON.stringify({
    ...validEvaluation(questionId),
    questionEvaluations: [
      validEvaluation(questionId).questionEvaluations[0],
      validEvaluation(questionId).questionEvaluations[0],
    ],
  }), questions));
});

test('rejects non-finite, negative, and above-rubric scores', () => {
  const questions = parseOneQuestion();
  const questionId = questions[0].question.questionId;

  for (const score of [-0.1, 5.1, Number.POSITIVE_INFINITY]) {
    assertInvalidAiOutput(() => parseInterviewEvaluationOutput(JSON.stringify({
      ...validEvaluation(questionId),
      questionEvaluations: [{ questionId, score, feedback: 'Feedback' }],
    }), questions));
  }
});
