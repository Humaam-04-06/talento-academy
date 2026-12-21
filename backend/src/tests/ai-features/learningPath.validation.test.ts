import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppError } from '../../utils/apiResponse';
import { parseLearningPathOutput } from '../../modules/learning-path/learningPath.validation';

const validOutput = {
  estimatedDuration: ' 8 weeks ',
  phases: [
    {
      title: ' Foundations ',
      description: ' Build the basics. ',
      estimatedDuration: ' 2 weeks ',
      objectives: [{ description: ' Learn core concepts. ' }],
      courseRecommendations: [{ courseId: 'catalog-course-1', reason: ' Matches the goal. ' }],
    },
  ],
};

function assertInvalidOutput(value: string): void {
  assert.throws(
    () => parseLearningPathOutput(value),
    (error: unknown) =>
      error instanceof AppError &&
      error.statusCode === 502 &&
      error.code === 'LEARNING_PATH_INVALID_AI_RESPONSE'
  );
}

test('parses and normalizes a valid roadmap while retaining recommendation IDs for service resolution', () => {
  const result = parseLearningPathOutput(JSON.stringify(validOutput));

  assert.deepEqual(result, {
    estimatedDuration: '8 weeks',
    phases: [
      {
        order: 1,
        title: 'Foundations',
        description: 'Build the basics.',
        estimatedDuration: '2 weeks',
        objectives: [{ description: 'Learn core concepts.' }],
        courseRecommendations: [{ courseId: 'catalog-course-1', reason: 'Matches the goal.' }],
      },
    ],
  });
});

test('rejects malformed JSON', () => {
  assertInvalidOutput('{"estimatedDuration":');
});

test('rejects missing required output fields', () => {
  assertInvalidOutput(JSON.stringify({ phases: validOutput.phases }));
  assertInvalidOutput(JSON.stringify({ ...validOutput, phases: [{ ...validOutput.phases[0], objectives: undefined }] }));
});

test('rejects invalid field types and blank required text', () => {
  assertInvalidOutput(JSON.stringify({ ...validOutput, estimatedDuration: 8 }));
  assertInvalidOutput(JSON.stringify({ ...validOutput, phases: [{ ...validOutput.phases[0], title: '  ' }] }));
  assertInvalidOutput(JSON.stringify({ ...validOutput, phases: [{ ...validOutput.phases[0], courseRecommendations: {} }] }));
});

test('rejects empty phase and objective arrays', () => {
  assertInvalidOutput(JSON.stringify({ ...validOutput, phases: [] }));
  assertInvalidOutput(JSON.stringify({
    ...validOutput,
    phases: [{ ...validOutput.phases[0], objectives: [] }],
  }));
});

test('rejects malformed or blank recommended course IDs', () => {
  for (const courseId of ['', '   ', 42, null]) {
    assertInvalidOutput(JSON.stringify({
      ...validOutput,
      phases: [{
        ...validOutput.phases[0],
        courseRecommendations: [{ courseId, reason: 'Relevant' }],
      }],
    }));
  }
});
