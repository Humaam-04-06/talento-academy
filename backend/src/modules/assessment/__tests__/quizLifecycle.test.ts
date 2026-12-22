import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { Course } from '../../../models/Course.model';
import { CourseModule } from '../../../models/CourseModule.model';
import { CourseTeacherAssignment } from '../../../models/CourseTeacherAssignment.model';
import { Enrollment } from '../../../models/Enrollment.model';
import { QuizAttempt } from '../../../models/QuizAttempt.model';
import { QuizQuestion } from '../../../models/QuizQuestion.model';
import { QuizResult } from '../../../models/QuizResult.model';
import { User } from '../../../models/User.model';
import { getPublishedQuizResult } from '../../quizzes/quiz.service';
import { apiCall, connectTestDb, createTestUser, startTestServer, type TestServer } from '../../../tests/lms/testHelper';

describe('Quiz persistence, timers, snapshots, review and publication', () => {
  let teacherId = '';
  let studentId = '';
  let courseId = '';
  let moduleId = '';
  let teacherToken = '';
  let studentToken = '';
  let server: TestServer;
  const quizIds: string[] = [];
  const attemptIds: string[] = [];

  before(async () => {
    await connectTestDb();
    server = await startTestServer();
    const teacher = await createTestUser('teacher', 'quiz');
    const student = await createTestUser('student', 'quiz');
    teacherId = teacher.user.id; studentId = student.user.id;
    teacherToken = teacher.token; studentToken = student.token;
    const course = await Course.create({ title: `Quiz Test ${Date.now()}`, description: 'Test', category: 'QA', duration: '1w', isPublished: true, admissionOpen: true, status: 'PUBLISHED' });
    courseId = course.id;
    const module = await CourseModule.create({ course: courseId, title: 'Quiz module', isPublished: true });
    moduleId = module.id;
    await CourseTeacherAssignment.create({ course: courseId, teacher: teacherId, assignedBy: teacherId, isActive: true });
    await Enrollment.create({ course: courseId, student: studentId, status: 'ACTIVE' });
  });

  after(async () => {
    if (attemptIds.length) { await QuizResult.deleteMany({ attempt: { $in: attemptIds } }); await QuizAttempt.deleteMany({ _id: { $in: attemptIds } }); }
    if (quizIds.length) { await QuizQuestion.deleteMany({ quiz: { $in: quizIds } }); await (await import('../../../models/Quiz.model')).Quiz.deleteMany({ _id: { $in: quizIds } }); }
    if (courseId) { await CourseModule.deleteMany({ course: courseId }); await Enrollment.deleteMany({ course: courseId }); await CourseTeacherAssignment.deleteMany({ course: courseId }); await Course.deleteOne({ _id: courseId }); }
    if (teacherId || studentId) await User.deleteMany({ _id: { $in: [teacherId, studentId] } });
    await server.close();
    await mongoose.disconnect();
  });

  let publishedQuizId = '';
  let submittedAttemptId = '';
  let mcqId = '';
  let subjectiveId = '';

  it('creates a mixed quiz over the API, autosaves and submits, auto-scores MCQ, hides written grade, and preserves its snapshot after edits', async () => {
    const created = await apiCall(server.baseUrl, 'POST', '/api/quizzes', { courseId, moduleId, title: 'Mixed quiz', timeLimitMinutes: 1, questionCount: 2, isPublished: true, questions: [
      { prompt: 'Original prompt', options: ['A', 'B'], correctAnswer: 'A', points: 1 },
      { type: 'SHORT_ANSWER', prompt: 'Explain your approach', points: 3 },
    ] }, teacherToken);
    assert.equal(created.status, 201);
    const quiz = created.json.data;
    quizIds.push(quiz.id);
    publishedQuizId = quiz.id;
    mcqId = quiz.questions[0].id;
    subjectiveId = quiz.questions[1].id;
    const started = await apiCall(server.baseUrl, 'POST', `/api/quizzes/${quiz.id}/start`, {}, studentToken);
    assert.equal(started.status, 200);
    const attemptId = started.json.data.attemptId;
    submittedAttemptId = attemptId;
    attemptIds.push(attemptId);
    const saved = await apiCall(server.baseUrl, 'PATCH', `/api/quizzes/${quiz.id}/answers`, { answers: [{ questionId: mcqId, answer: 'A' }, { questionId: subjectiveId, answer: 'My explanation' }] }, studentToken);
    assert.equal(saved.status, 200);
    const inProgress = await QuizAttempt.findById(attemptId);
    assert.equal(inProgress?.questionSnapshots[0].prompt, 'Original prompt');
    assert.equal(inProgress?.questionSnapshots[0].correctAnswer, 'A');
    const submitted = await apiCall(server.baseUrl, 'POST', `/api/quizzes/${quiz.id}/submit`, { answers: [] }, studentToken);
    assert.equal(submitted.status, 200);
    assert.equal(submitted.json.data.pendingReview, true);
    assert.equal(submitted.json.data.score, undefined, 'student response must not expose unpublished score');
    const resultBeforeReview = await QuizResult.findOne({ attempt: attemptId });
    assert.equal(resultBeforeReview?.score, 1, 'objective MCQ score is persisted immediately');
    assert.equal(resultBeforeReview?.isPublished, false);
    const hiddenResult = await apiCall(server.baseUrl, 'GET', `/api/quizzes/${quiz.id}/results/me`, undefined, studentToken);
    assert.equal(hiddenResult.status, 404);
    const edited = await apiCall(server.baseUrl, 'PATCH', `/api/quizzes/${quiz.id}`, { questions: [
      { id: mcqId, prompt: 'Edited after submission', options: ['A', 'B'], correctAnswer: 'B', points: 1 },
      { id: subjectiveId, type: 'SHORT_ANSWER', prompt: 'Edited written question', points: 3 },
    ] }, teacherToken);
    assert.equal(edited.status, 200);
    assert.equal(edited.json.data.questions[0].prompt, 'Edited after submission');
    const autosubmit = await QuizAttempt.findById(attemptId);
    assert.equal(autosubmit?.questionSnapshots[0].prompt, 'Original prompt');
    assert.equal(autosubmit?.questionSnapshots[0].correctAnswer, 'A');
    assert.equal(autosubmit?.status, 'SUBMITTED');
    const finalized = await apiCall(server.baseUrl, 'POST', `/api/quizzes/attempts/${attemptId}/finalize`, { grades: [{ questionId: subjectiveId, points: 2 }], feedback: 'Good explanation' }, teacherToken);
    assert.equal(finalized.status, 200);
    assert.equal(finalized.json.data.score, 3);
    const visibleResult = await apiCall(server.baseUrl, 'GET', `/api/quizzes/${quiz.id}/results/me`, undefined, studentToken);
    assert.equal(visibleResult.status, 200);
    assert.equal(visibleResult.json.data.isPublished, true);
    assert.equal((await getPublishedQuizResult(studentId, quiz.id)).score, 3);
  });

  it('automatically submits an expired attempt without a student submit call', async () => {
    const created = await apiCall(server.baseUrl, 'POST', '/api/quizzes', { courseId, moduleId, title: 'Short timer', timeLimitMinutes: 1, questionCount: 1, isPublished: true, questions: [{ prompt: 'Timed question', options: ['yes', 'no'], correctAnswer: 'yes' }] }, teacherToken);
    assert.equal(created.status, 201);
    quizIds.push(created.json.data.id);
    const questionId = created.json.data.questions[0].id;
    const started = await apiCall(server.baseUrl, 'POST', `/api/quizzes/${created.json.data.id}/start`, {}, studentToken);
    assert.equal(started.status, 200);
    const attemptId = started.json.data.attemptId;
    attemptIds.push(attemptId);
    const saved = await apiCall(server.baseUrl, 'PATCH', `/api/quizzes/${created.json.data.id}/answers`, { answers: [{ questionId, answer: 'yes' }] }, studentToken);
    assert.equal(saved.status, 200);
    await new Promise((resolve) => setTimeout(resolve, 61_500));
    const expired = await QuizAttempt.findById(attemptId);
    assert.equal(expired?.status, 'GRADED');
    assert.ok(expired?.autoSubmittedAt);
    assert.equal((await QuizResult.findOne({ attempt: attemptId }))?.score, 1);
  });

  it('returns 403 when wrong-role users hit quiz creation, attempt and grading endpoints', async () => {
    assert.ok(publishedQuizId);
    for (const [method, path, body, token] of [
      ['POST', '/api/quizzes', { courseId, moduleId, title: 'forbidden', timeLimitMinutes: 1, questionCount: 1 }, studentToken],
      ['POST', `/api/quizzes/${publishedQuizId}/start`, undefined, teacherToken],
      ['PATCH', `/api/quizzes/${publishedQuizId}/answers`, { answers: [] }, teacherToken],
      ['POST', `/api/quizzes/${publishedQuizId}/submit`, { answers: [] }, teacherToken],
      ['GET', `/api/quizzes/${publishedQuizId}/results/me`, undefined, teacherToken],
      ['POST', `/api/quizzes/attempts/${submittedAttemptId}/finalize`, { grades: [] }, studentToken],
    ] as const) {
      const response = await apiCall(server.baseUrl, method, path, body, token);
      assert.equal(response.status, 403, `${method} ${path}`);
    }
  });
});
