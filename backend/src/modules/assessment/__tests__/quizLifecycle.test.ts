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
import { createTeacherQuiz, finalizeQuizResult, getPublishedQuizResult, saveStudentQuizAnswers, startStudentQuiz, submitStudentQuiz } from '../../quizzes/quiz.service';
import { connectTestDb, createTestUser } from '../../../tests/lms/testHelper';

describe('Quiz persistence, timers, snapshots, review and publication', () => {
  let teacherId = '';
  let studentId = '';
  let courseId = '';
  let moduleId = '';
  const quizIds: string[] = [];
  const attemptIds: string[] = [];

  before(async () => {
    await connectTestDb();
    const teacher = await createTestUser('teacher', 'quiz');
    const student = await createTestUser('student', 'quiz');
    teacherId = teacher.user.id; studentId = student.user.id;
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
    await mongoose.disconnect();
  });

  it('snapshots question versions, autosaves answers, auto-submits at timeout and stores objective score', async () => {
    const quiz = await createTeacherQuiz(teacherId, { courseId, moduleId, title: 'Timed objective', timeLimitMinutes: 1, questionCount: 1, isPublished: true, questions: [{ prompt: 'Original prompt', options: ['A', 'B'], correctAnswer: 'A' }] });
    quizIds.push(quiz.id);
    const questionId = quiz.questions[0].id;
    const attempt = await startStudentQuiz(studentId, quiz.id);
    attemptIds.push(attempt.attemptId);
    await QuizQuestion.findByIdAndUpdate(questionId, { prompt: 'Changed prompt', correctAnswer: 'B', version: 2 });
    await saveStudentQuizAnswers(studentId, quiz.id, [{ questionId, answer: 'A' }]);
    const inProgress = await QuizAttempt.findById(attempt.attemptId);
    assert.equal(inProgress?.questionSnapshots[0].prompt, 'Original prompt');
    inProgress!.expiresAt = new Date(Date.now() - 1000); await inProgress!.save();
    const autosubmit = await saveStudentQuizAnswers(studentId, quiz.id, []);
    assert.equal(autosubmit.autoSubmitted, true);
    assert.ok(autosubmit.attempt.autoSubmittedAt);
    const result = await QuizResult.findOne({ attempt: attempt.attemptId });
    assert.equal(result?.score, 1);
    assert.equal(result?.isPublished, true);
  });

  it('keeps free-text result hidden until teacher finalizes it', async () => {
    const quiz = await createTeacherQuiz(teacherId, { courseId, moduleId, title: 'Written response', timeLimitMinutes: 1, questionCount: 1, isPublished: true, questions: [{ type: 'SHORT_ANSWER', prompt: 'Explain your approach', points: 3 }] });
    quizIds.push(quiz.id);
    const questionId = quiz.questions[0].id;
    const attempt = await startStudentQuiz(studentId, quiz.id); attemptIds.push(attempt.attemptId);
    await saveStudentQuizAnswers(studentId, quiz.id, [{ questionId, answer: 'My explanation' }]);
    await submitStudentQuiz(studentId, quiz.id, []);
    await assert.rejects(getPublishedQuizResult(studentId, quiz.id), (error: unknown) => error instanceof Error && error.message.includes('not available'));
    const result = await finalizeQuizResult(teacherId, attempt.attemptId, [{ questionId, points: 2 }], 'Good explanation');
    assert.equal(result.score, 2);
    const published = await getPublishedQuizResult(studentId, quiz.id);
    assert.equal(published.isPublished, true);
  });
});
