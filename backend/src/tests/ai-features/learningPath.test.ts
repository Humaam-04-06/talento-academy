import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Request, Response } from 'express';
import { Course } from '../../models/Course.model';
import { CourseModule } from '../../models/CourseModule.model';
import { Enrollment } from '../../models/Enrollment.model';
import { Lesson } from '../../models/Lesson.model';
import { QuizAttempt } from '../../models/QuizAttempt.model';
import { QuizResult } from '../../models/QuizResult.model';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { createLearningPathController, generateLearningPath } from '../../modules/learning-path/learningPath.controller';
import learningPathRouter from '../../modules/learning-path/learningPath.routes';
import {
  COURSE_ELIGIBILITY_FILTER,
  createLearningPathService,
  loadEligibleCourses,
  loadStudentContext,
  projectPublishedCurriculum,
  type CourseCandidate,
  type LearningPathStudentContext,
} from '../../modules/learning-path/learningPath.service';
import type { LearningPathGenerationInput } from '../../modules/learning-path/learningPath.types';

const validInput: LearningPathGenerationInput = {
  learningGoal: 'Learn web development',
  skills: [],
  interests: ['web development'],
  weeklyHours: 5,
};

const eligibleCourse: CourseCandidate = {
  courseId: 'eligible-course',
  title: 'Web Development',
  category: 'Technology',
  level: 'beginner',
  duration: '8 weeks',
  description: 'A course description',
  outcomes: [],
  prerequisites: [],
};

const emptyContext: LearningPathStudentContext = {
  enrollments: [],
  quizAttempts: [],
  curriculum: [],
};

function responseRecorder(): { response: Response; getStatus: () => number; getBody: () => unknown } {
  let statusCode = 200;
  let body: unknown;
  const response = {
    status(code: number) { statusCode = code; return this; },
    json(value: unknown) { body = value; return this; },
  } as unknown as Response;
  return { response, getStatus: () => statusCode, getBody: () => body };
}

test('authenticate rejects a missing token and student role middleware rejects other roles', async () => {
  const unauthenticated = responseRecorder();
  const req = { header: () => '' } as unknown as Request;
  await authenticate(req, unauthenticated.response, (() => undefined) as never);
  assert.equal(unauthenticated.getStatus(), 401);

  const invalidToken = responseRecorder();
  await authenticate({ header: () => 'Bearer invalid-token' } as unknown as Request, invalidToken.response, (() => undefined) as never);
  assert.equal(invalidToken.getStatus(), 401);

  const forbidden = responseRecorder();
  const roleRequest = { user: { id: 'teacher-1', role: 'teacher', email: 't@example.test', name: 'Teacher' } } as unknown as Request;
  let nextCalled = false;
  authorizeRole('student')(roleRequest, forbidden.response, (() => { nextCalled = true; }) as never);
  assert.equal(forbidden.getStatus(), 403);
  assert.equal(nextCalled, false);
});

test('actual Learning Path POST route registers authenticate, student authorization, then controller', () => {
  type RouteLayer = {
    route?: {
      path: string;
      methods: { post?: boolean };
      stack: Array<{ handle: (...args: unknown[]) => unknown }>;
    };
  };
  const router = learningPathRouter as unknown as { stack: RouteLayer[] };
  const route = router.stack.find((layer) => layer.route?.path === '/' && layer.route.methods.post)?.route;
  assert.ok(route);
  const handlers = route.stack.map(({ handle }) => handle);
  assert.equal(handlers.length, 3);
  assert.equal(handlers[0], authenticate);
  assert.equal(handlers[2], generateLearningPath);

  const denied = responseRecorder();
  let nextCalled = false;
  handlers[1](
    { user: { id: 'teacher-1', role: 'teacher', email: 't@example.test', name: 'Teacher' } } as unknown as Request,
    denied.response,
    (() => { nextCalled = true; }) as never
  );
  assert.equal(denied.getStatus(), 403);
  assert.equal(nextCalled, false);
});

test('Mongo context loader scopes student records and selects no private answer data', async () => {
  const originalEnrollmentFind = Enrollment.find;
  const originalAttemptFind = QuizAttempt.find;
  const originalResultFind = QuizResult.find;
  const originalModuleFind = CourseModule.find;
  const originalLessonFind = Lesson.find;
  const observed: Record<string, unknown> = {};
  try {
    Enrollment.find = ((filter: unknown) => {
      observed.enrollmentFilter = filter;
      return { select: (fields: string) => { observed.enrollmentSelect = fields; return { lean: async () => [{ course: 'course-1', status: 'ACTIVE' }] }; } };
    }) as typeof Enrollment.find;
    QuizAttempt.find = ((filter: unknown) => {
      observed.attemptFilter = filter;
      return { select: (fields: string) => { observed.attemptSelect = fields; return { lean: async () => [
        { _id: 'attempt-1', quiz: 'quiz-1', status: 'SUBMITTED', attemptNumber: 1, submittedAt: new Date('2026-12-20T00:00:00Z'), questionSnapshots: ['must not be selected'], answers: ['must not be selected'] },
        { _id: 'attempt-2', quiz: 'quiz-1', status: 'GRADED', attemptNumber: 2, submittedAt: new Date('2026-12-21T00:00:00Z'), questionSnapshots: ['must not be selected'], answers: ['must not be selected'] },
      ] }; } };
    }) as typeof QuizAttempt.find;
    QuizResult.find = ((filter: unknown) => {
      observed.resultFilter = filter;
      return { select: (fields: string) => { observed.resultSelect = fields; return { lean: async () => [
        { attempt: 'attempt-2', quiz: 'quiz-1', score: 8, totalPoints: 10, percentage: 80, passed: true, correctAnswer: 'must not be selected' },
        { attempt: 'missing-attempt', quiz: 'quiz-1', score: 2, totalPoints: 10, percentage: 20, passed: false },
        { attempt: 'attempt-1', quiz: 'different-quiz', score: 10, totalPoints: 10, percentage: 100, passed: true },
      ] }; } };
    }) as typeof QuizResult.find;
    CourseModule.find = ((filter: unknown) => {
      observed.moduleFilter = filter;
      return { select: (fields: string) => { observed.moduleSelect = fields; return { sort: () => ({ lean: async () => [{ _id: 'module-1', course: 'course-1', title: 'Module', sortOrder: 1, isPublished: true }] }) }; } };
    }) as typeof CourseModule.find;
    Lesson.find = ((filter: unknown) => {
      observed.lessonFilter = filter;
      return { select: (fields: string) => { observed.lessonSelect = fields; return { sort: () => ({ lean: async () => [{ _id: 'lesson-1', course: 'course-1', module: 'module-1', title: 'Lesson', sortOrder: 1, durationMinutes: 30, isPublished: true }] }) }; } };
    }) as typeof Lesson.find;

    const context = await loadStudentContext('authenticated-student', ['course-1']);
    assert.deepEqual(observed.enrollmentFilter, { student: 'authenticated-student' });
    assert.deepEqual(observed.attemptFilter, { student: 'authenticated-student' });
    assert.deepEqual(observed.resultFilter, { student: 'authenticated-student' });
    assert.deepEqual(observed.moduleFilter, { course: { $in: ['course-1'] }, isPublished: true });
    assert.deepEqual(observed.lessonFilter, {
      course: { $in: ['course-1'] },
      module: { $in: ['module-1'] },
      isPublished: true,
    });
    assert.equal(observed.attemptSelect, '_id quiz status attemptNumber submittedAt');
    assert.equal(observed.resultSelect, 'quiz attempt score totalPoints percentage passed');
    assert.equal(String(observed.attemptSelect).includes('answers'), false);
    assert.equal(String(observed.resultSelect).includes('correctAnswer'), false);
    assert.deepEqual(context.curriculum[0].modules.map(({ title }) => title), ['Module']);
    assert.deepEqual(context.quizAttempts, [
      {
        quizId: 'quiz-1', status: 'SUBMITTED', attemptNumber: 1,
        submittedAt: '2026-12-20T00:00:00.000Z',
      },
      {
        quizId: 'quiz-1', status: 'GRADED', attemptNumber: 2,
        submittedAt: '2026-12-21T00:00:00.000Z',
        result: { score: 8, totalPoints: 10, percentage: 80, passed: true },
      },
    ]);
    assert.equal(JSON.stringify(context).includes('questionSnapshots'), false);
    assert.equal(JSON.stringify(context).includes('correctAnswer'), false);
  } finally {
    Enrollment.find = originalEnrollmentFind;
    QuizAttempt.find = originalAttemptFind;
    QuizResult.find = originalResultFind;
    CourseModule.find = originalModuleFind;
    Lesson.find = originalLessonFind;
  }
});

test('controller uses the authenticated ID even when the body contains client identity fields', async () => {
  let usedStudentId = '';
  const controller = createLearningPathController({
    async generateLearningPath(_input, studentId) {
      usedStudentId = studentId;
      return {
        learningPathId: 'ephemeral-id',
        learningGoal: validInput.learningGoal,
        phases: [],
        estimatedDuration: '8 weeks',
      };
    },
  });
  const recorder = responseRecorder();
  await controller({
    body: { ...validInput, studentId: 'attacker-id', userId: 'other-id' },
    user: { id: 'authenticated-student', role: 'student', email: 's@example.test', name: 'Student' },
  } as unknown as Request, recorder.response);
  assert.equal(usedStudentId, 'authenticated-student');
  assert.equal(recorder.getStatus(), 200);
});

test('service scopes context to authenticated student and sends only minimized context to the LLM', async () => {
  let contextStudentId = '';
  let prompt: Record<string, unknown> | undefined;
  const service = createLearningPathService({
    async loadEligibleCourses() { return [eligibleCourse]; },
    async loadStudentContext(studentId, eligibleCourseIds) {
      contextStudentId = studentId;
      assert.deepEqual(eligibleCourseIds, ['eligible-course']);
      return {
        enrollments: [{ courseId: 'eligible-course', status: 'ACTIVE' }],
        quizAttempts: [{
          quizId: 'quiz-1', status: 'SUBMITTED', attemptNumber: 1,
          result: { score: 8, totalPoints: 10, percentage: 80, passed: true },
        }],
        curriculum: [],
      };
    },
    async generateCompletion(request) {
      prompt = JSON.parse(request.messages[1].content) as Record<string, unknown>;
      return {
        content: JSON.stringify({
          estimatedDuration: '8 weeks',
          phases: [{
            title: 'Foundations', description: 'Start here', estimatedDuration: '2 weeks',
            objectives: [{ description: 'Learn basics' }],
            courseRecommendations: [
              { courseId: 'eligible-course', reason: 'Relevant' },
              { courseId: 'unknown-course', reason: 'Invented ID' },
            ],
          }],
        }),
        model: 'test', provider: 'test',
      };
    },
  });

  const result = await service.generateLearningPath(validInput, 'authenticated-student');
  assert.equal(contextStudentId, 'authenticated-student');
  assert.deepEqual(Object.keys(prompt?.studentContext as object).sort(), ['curriculum', 'enrollments', 'quizAttempts']);
  const promptText = JSON.stringify(prompt);
  assert.equal(promptText.includes('correctAnswer'), false);
  assert.equal(promptText.includes('questionSnapshots'), false);
  assert.equal(promptText.includes('answers'), false);
  assert.deepEqual(result.phases[0].recommendedCourses.map(({ courseId }) => courseId), ['eligible-course']);
});

test('empty student context does not prevent learning path generation', async () => {
  let completionCalled = false;
  const service = createLearningPathService({
    async loadEligibleCourses() { return []; },
    async loadStudentContext() { return emptyContext; },
    async generateCompletion() {
      completionCalled = true;
      return {
        content: JSON.stringify({
          estimatedDuration: '4 weeks',
          phases: [{ title: 'Start', description: 'Begin', estimatedDuration: '4 weeks', objectives: [{ description: 'Start with the fundamentals' }], courseRecommendations: [] }],
        }),
        model: 'test', provider: 'test',
      };
    },
  });
  const result = await service.generateLearningPath(validInput, 'student-1');
  assert.equal(completionCalled, true);
  assert.equal(result.phases.length, 1);
});

test('eligible course query excludes draft, closed, archived, and unpublished records', async () => {
  const originalFind = Course.find;
  let filter: unknown;
  try {
    Course.find = ((query: unknown) => {
      filter = query;
      return { select: () => ({ lean: async () => [] }) };
    }) as unknown as typeof Course.find;
    assert.deepEqual(await loadEligibleCourses(), []);
  } finally {
    Course.find = originalFind;
  }
  assert.deepEqual(filter, {
    isPublished: true,
    admissionOpen: true,
    status: 'PUBLISHED',
  });
  assert.deepEqual(COURSE_ELIGIBILITY_FILTER, filter);
});

test('curriculum projection excludes unpublished and cross-course records and preserves ordering', () => {
  const curriculum = projectPublishedCurriculum(
    ['course-1'],
    [
      { _id: 'module-2', course: 'course-1', title: 'Second', sortOrder: 2, isPublished: true },
      { _id: 'module-hidden', course: 'course-1', title: 'Hidden', sortOrder: 0, isPublished: false },
      { _id: 'module-1', course: 'course-1', title: 'First', sortOrder: 1, isPublished: true },
      { _id: 'other-course-module', course: 'course-2', title: 'Other', sortOrder: 0, isPublished: true },
    ],
    [
      { _id: 'lesson-2', course: 'course-1', module: 'module-1', title: 'Second lesson', sortOrder: 2, isPublished: true },
      { _id: 'lesson-hidden', course: 'course-1', module: 'module-1', title: 'Hidden lesson', sortOrder: 0, isPublished: false },
      { _id: 'lesson-1', course: 'course-1', module: 'module-1', title: 'First lesson', sortOrder: 1, isPublished: true },
      { _id: 'lesson-other', course: 'course-2', module: 'other-course-module', title: 'Other course', sortOrder: 1, isPublished: true },
    ]
  );
  assert.deepEqual(curriculum[0].modules.map(({ title }) => title), ['First', 'Second']);
  assert.deepEqual(curriculum[0].modules[0].lessons.map(({ title }) => title), ['First lesson', 'Second lesson']);
});

test('existing request validation still rejects malformed request input', async () => {
  const controller = createLearningPathController({
    async generateLearningPath() { throw new Error('must not be called'); },
  });
  const recorder = responseRecorder();
  await controller({ body: { ...validInput, weeklyHours: 0 }, user: { id: 'student-1', role: 'student' } } as unknown as Request, recorder.response);
  assert.equal(recorder.getStatus(), 400);
});
