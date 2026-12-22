import mongoose from 'mongoose';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { Enrollment } from '../../models/Enrollment.model';
import { Quiz } from '../../models/Quiz.model';
import { QuizAttempt } from '../../models/QuizAttempt.model';
import { QuizQuestion } from '../../models/QuizQuestion.model';
import { QuizResult } from '../../models/QuizResult.model';
import { AppError } from '../../utils/apiResponse';

export interface QuizQuestionInput {
  prompt: string;
  type?: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  options?: string[];
  correctAnswer?: string;
  points?: number;
}

function ensureObjectId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

async function teacherOwnsCourse(teacherId: string, courseId: string): Promise<boolean> {
  const assignment = await CourseTeacherAssignment.findOne({
    teacher: teacherId,
    course: courseId,
    isActive: true,
  });
  return Boolean(assignment);
}

function serializeQuiz(
  quiz: InstanceType<typeof Quiz>,
  questions: Array<InstanceType<typeof QuizQuestion>>,
  includeAnswers: boolean
) {
  return {
    id: quiz._id.toString(),
    course: quiz.course,
    title: quiz.title,
    description: quiz.description ?? '',
    timeLimitMinutes: quiz.timeLimitMinutes,
    passingScorePercent: quiz.passingScorePercent,
    difficulty: quiz.difficulty,
    source: quiz.source,
    isPublished: quiz.isPublished,
    createdAt: quiz.createdAt,
    questions: questions
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((question) => ({
        id: question._id.toString(),
        prompt: question.prompt,
        type: question.type,
        options: question.options,
        points: question.points,
        ...(includeAnswers ? { correctAnswer: question.correctAnswer } : {}),
      })),
  };
}

export async function listQuizzesForUser(userId: string, role: string) {
  if (role === 'teacher') {
    const quizzes = await Quiz.find({ createdBy: userId }).populate('course', 'title').sort({ createdAt: -1 });
    const questions = await QuizQuestion.find({ quiz: { $in: quizzes.map((quiz) => quiz._id) } });
    return quizzes.map((quiz) =>
      serializeQuiz(
        quiz,
        questions.filter((question) => String(question.quiz) === String(quiz._id)),
        true
      )
    );
  }

  if (role === 'student') {
    const enrollments = await Enrollment.find({
      student: userId,
      status: { $in: ['ACTIVE', 'COMPLETED'] },
    }).select('course');
    const quizzes = await Quiz.find({
      course: { $in: enrollments.map((item) => item.course) },
      isPublished: true,
    })
      .populate('course', 'title')
      .sort({ createdAt: -1 });
    const questions = await QuizQuestion.find({ quiz: { $in: quizzes.map((quiz) => quiz._id) } });
    return quizzes.map((quiz) =>
      serializeQuiz(
        quiz,
        questions.filter((question) => String(question.quiz) === String(quiz._id)),
        false
      )
    );
  }

  throw new AppError('You do not have permission to view quizzes', 403, 'AUTH_FORBIDDEN');
}

export async function getQuizForUser(quizId: string, userId: string, role: string) {
  ensureObjectId(quizId, 'quiz');
  const quiz = await Quiz.findById(quizId).populate('course', 'title');
  if (!quiz) {
    throw new AppError('Quiz not found', 404, 'QUIZ_NOT_FOUND');
  }

  if (role === 'teacher') {
    if (String(quiz.createdBy) !== userId) {
      throw new AppError('You can only open quizzes you created', 403, 'AUTH_FORBIDDEN');
    }
  } else if (role === 'student') {
    const enrolled = await Enrollment.findOne({
      student: userId,
      course: quiz.course,
      status: { $in: ['ACTIVE', 'COMPLETED'] },
    });
    if (!quiz.isPublished || !enrolled) {
      throw new AppError('This quiz is not available', 403, 'AUTH_FORBIDDEN');
    }
  } else {
    throw new AppError('You do not have permission to view this quiz', 403, 'AUTH_FORBIDDEN');
  }

  const questions = await QuizQuestion.find({ quiz: quiz._id });
  return serializeQuiz(quiz, questions, role === 'teacher');
}

export async function createTeacherQuiz(
  teacherId: string,
  input: {
    courseId: string;
    title: string;
    description?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    passingScorePercent?: number;
    isPublished?: boolean;
    questions: QuizQuestionInput[];
  }
) {
  ensureObjectId(input.courseId, 'course');
  if (!(await teacherOwnsCourse(teacherId, input.courseId))) {
    throw new AppError('You can add quizzes only for your assigned courses', 403, 'AUTH_FORBIDDEN');
  }
  if (!input.title?.trim()) {
    throw new AppError('Quiz title is required', 400, 'VALIDATION_ERROR');
  }
  if (!Array.isArray(input.questions) || input.questions.length === 0) {
    throw new AppError('Add at least one quiz question', 400, 'VALIDATION_ERROR');
  }

  const normalizedQuestions = input.questions.map((question, index) => {
    const type = question.type ?? 'MCQ';
    const options = (question.options ?? []).map((option) => option.trim()).filter(Boolean);
    const correctAnswer = question.correctAnswer?.trim() ?? '';
    if (!question.prompt?.trim() || (type !== 'SHORT_ANSWER' && (options.length < 2 || !correctAnswer || !options.includes(correctAnswer))) || (type === 'TRUE_FALSE' && !['true','false'].includes(correctAnswer.toLowerCase()))) {
      throw new AppError('Each objective question needs valid options and a matching answer; free-text questions need a prompt', 400, 'VALIDATION_ERROR');
    }
    return {
      prompt: question.prompt.trim(),
      type,
      options,
      correctAnswer,
      points: question.points && question.points > 0 ? question.points : 1,
      source: 'MANUAL' as const,
      sortOrder: index,
    };
  });

  const quiz = await Quiz.create({
    course: input.courseId,
    createdBy: teacherId,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    difficulty: input.difficulty ?? 'medium',
    passingScorePercent: input.passingScorePercent ?? 60,
    source: 'MANUAL',
    isPublished: Boolean(input.isPublished),
  });

  await QuizQuestion.insertMany(
    normalizedQuestions.map((question) => ({
      ...question,
      quiz: quiz._id,
    }))
  );

  return getQuizForUser(quiz._id.toString(), teacherId, 'teacher');
}

export async function updateTeacherQuiz(
  teacherId: string,
  quizId: string,
  updates: { title?: string; description?: string; isPublished?: boolean }
) {
  ensureObjectId(quizId, 'quiz');
  const quiz = await Quiz.findById(quizId);
  if (!quiz || String(quiz.createdBy) !== teacherId) {
    throw new AppError('Quiz not found', 404, 'QUIZ_NOT_FOUND');
  }
  if (typeof updates.title === 'string' && updates.title.trim()) {
    quiz.title = updates.title.trim();
  }
  if (typeof updates.description === 'string') {
    quiz.description = updates.description.trim();
  }
  if (typeof updates.isPublished === 'boolean') {
    quiz.isPublished = updates.isPublished;
  }
  await quiz.save();
  return getQuizForUser(quizId, teacherId, 'teacher');
}

export async function submitStudentQuiz(
  studentId: string,
  quizId: string,
  answers: Array<{ questionId: string; answer: string }>
) {
  const quizView = await getQuizForUser(quizId, studentId, 'student');
  const questions = await QuizQuestion.find({ quiz: quizId });
  if (!Array.isArray(answers)) {
    throw new AppError('Submit an answer for each question', 400, 'VALIDATION_ERROR');
  }

  const activeAttempt = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' });
  if (activeAttempt?.expiresAt && Date.now() >= activeAttempt.expiresAt.getTime()) {
    await saveStudentQuizAnswers(studentId, quizId, []);
    throw new AppError('Quiz time has expired; attempt was submitted automatically', 409, 'QUIZ_TIME_EXPIRED');
  }
  const answerMap = new Map(activeAttempt?.answers.map((item) => [item.questionId.toString(), item.answer]) ?? []);
  for (const item of answers) answerMap.set(item.questionId, item.answer);
  if (answerMap.size === 0) throw new AppError('Submit an answer for each question', 400, 'VALIDATION_ERROR');
  let score = 0;
  let totalPoints = 0;
  const questionResults = questions.map((question) => {
    const snapshot = activeAttempt?.questionSnapshots.find((item) => String(item.questionId) === question._id.toString());
    const points = snapshot?.points ?? question.points;
    const correctAnswer = snapshot?.correctAnswer ?? question.correctAnswer;
    const selected = (answerMap.get(question._id.toString()) ?? '').trim();
    const isCorrect = question.type !== 'SHORT_ANSWER' && selected === correctAnswer;
    totalPoints += points;
    if (isCorrect) score += points;
    return {
      questionId: question._id.toString(),
      prompt: snapshot?.prompt ?? question.prompt,
      selectedAnswer: selected,
      correctAnswer,
      isCorrect,
      pointsEarned: isCorrect ? points : 0,
      pointsPossible: points,
    };
  });

  const previousAttempts = activeAttempt ? activeAttempt.attemptNumber - 1 : await QuizAttempt.countDocuments({ quiz: quizId, student: studentId });
  const startedAt = activeAttempt?.startedAt ?? new Date();
  const attempt = activeAttempt ?? await QuizAttempt.create({
    quiz: quizId,
    student: studentId,
    attemptNumber: previousAttempts + 1,
    status: 'SUBMITTED',
    startedAt,
    submittedAt: startedAt,
    expiresAt: quizView.timeLimitMinutes ? new Date(startedAt.getTime() + quizView.timeLimitMinutes * 60_000) : undefined,
    questionSnapshots: questions.map((question) => ({
      questionId: question._id,
      version: question.version,
      prompt: question.prompt,
      type: question.type,
      options: question.options,
      correctAnswer: question.correctAnswer,
      points: question.points,
    })),
    answers: questions.map((question) => ({
      questionId: question._id,
      answer: answerMap.get(question._id.toString()) ?? '',
    })),
  });
  if (activeAttempt) {
    activeAttempt.answers = questions.map((question) => ({ questionId: question._id, answer: answerMap.get(question._id.toString()) ?? '' }));
    activeAttempt.status = 'SUBMITTED';
    activeAttempt.submittedAt = new Date();
    await activeAttempt.save();
  }

  const subjective = questions.some((question) => (activeAttempt?.questionSnapshots.find((item) => String(item.questionId) === question._id.toString())?.type ?? question.type) === 'SHORT_ANSWER');
  const percentage = totalPoints === 0 ? 0 : Math.round((score / totalPoints) * 100);
  const quiz = await Quiz.findById(quizId);
  const result = await QuizResult.create({
    attempt: attempt._id,
    quiz: quizId,
    student: studentId,
    score: subjective ? 0 : score,
    totalPoints,
    percentage: subjective ? 0 : percentage,
    passed: !subjective && percentage >= (quiz?.passingScorePercent ?? 60),
    isPublished: !subjective,
  });

  return {
    quizId: quizView.id,
    title: quizView.title,
    submitted: true,
    pendingReview: subjective,
    resultPublished: result.isPublished,
  };
}

/** Start a durable attempt and freeze the question set for this student. */
export async function startStudentQuiz(studentId: string, quizId: string) {
  await getQuizForUser(quizId, studentId, 'student');
  const quiz = await Quiz.findById(quizId);
  const active = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' });
  if (active) return active;
  const previousAttempts = await QuizAttempt.countDocuments({ quiz: quizId, student: studentId });
  const questions = await QuizQuestion.find({ quiz: quizId }).sort({ sortOrder: 1 });
  const now = new Date();
  return QuizAttempt.create({
    quiz: quizId, student: studentId, attemptNumber: previousAttempts + 1, status: 'IN_PROGRESS',
    startedAt: now,
    expiresAt: quiz?.timeLimitMinutes ? new Date(now.getTime() + quiz.timeLimitMinutes * 60_000) : undefined,
    questionSnapshots: questions.map((q) => ({ questionId: q._id, version: q.version, prompt: q.prompt, type: q.type, options: q.options, correctAnswer: q.correctAnswer, points: q.points })),
    answers: [],
  });
}

/** Autosave answers; when the deadline has passed, persist submission and grade objective items. */
export async function saveStudentQuizAnswers(studentId: string, quizId: string, answers: Array<{questionId:string;answer:string}>) {
  const attempt = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' });
  if (!attempt) throw new AppError('No in-progress attempt', 404, 'QUIZ_ATTEMPT_NOT_FOUND');
  if (attempt.expiresAt && Date.now() >= attempt.expiresAt.getTime()) {
    attempt.status = 'SUBMITTED'; attempt.submittedAt = new Date(); attempt.autoSubmittedAt = new Date(); await attempt.save();
    const saved = new Map(attempt.answers.map((a) => [a.questionId.toString(), a.answer.trim()]));
    let totalPoints = 0;
    let score = 0;
    const needsReview = attempt.questionSnapshots.some((q) => q.type === 'SHORT_ANSWER');
    for (const question of attempt.questionSnapshots) {
      totalPoints += question.points;
      if (question.type !== 'SHORT_ANSWER' && saved.get(question.questionId.toString()) === question.correctAnswer) score += question.points;
    }
    const quiz = await Quiz.findById(quizId);
    const percentage = totalPoints ? Math.round(score / totalPoints * 100) : 0;
    await QuizResult.findOneAndUpdate(
      { attempt: attempt._id },
      { $setOnInsert: { attempt: attempt._id, quiz: quizId, student: studentId, score: needsReview ? 0 : score, totalPoints, percentage: needsReview ? 0 : percentage, passed: !needsReview && percentage >= (quiz?.passingScorePercent ?? 60), isPublished: !needsReview } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return { attempt, autoSubmitted: true };
  }
  const valid = new Set(attempt.questionSnapshots.map((q) => q.questionId.toString()));
  const saved = new Map(attempt.answers.map((a) => [a.questionId.toString(), a.answer]));
  for (const item of answers) {
    if (!valid.has(item.questionId) || typeof item.answer !== 'string') throw new AppError('Invalid quiz answer', 400, 'VALIDATION_ERROR');
    saved.set(item.questionId, item.answer);
  }
  attempt.answers = [...saved].map(([questionId, answer]) => ({ questionId: new mongoose.Types.ObjectId(questionId), answer }));
  await attempt.save();
  return { attempt, autoSubmitted: false };
}

/** Teacher finalizes pending subjective grading; students only see published results. */
export async function finalizeQuizResult(teacherId: string, attemptId: string, grades: Array<{questionId:string;points:number}>, feedback = '') {
  const attempt = await QuizAttempt.findById(attemptId);
  if (!attempt) throw new AppError('Attempt not found', 404, 'QUIZ_ATTEMPT_NOT_FOUND');
  const quiz = await Quiz.findById(attempt.quiz);
  if (!quiz || String(quiz.createdBy) !== teacherId) throw new AppError('Quiz not found', 404, 'QUIZ_NOT_FOUND');
  const answers = new Map(attempt.answers.map((a) => [a.questionId.toString(), a.answer.trim()]));
  const gradeById = new Map(grades.map((g) => [g.questionId, g.points]));
  let score = 0; let totalPoints = 0;
  for (const q of attempt.questionSnapshots) {
    totalPoints += q.points;
    const awarded = q.type === 'SHORT_ANSWER' ? (gradeById.get(q.questionId.toString()) ?? 0) : (answers.get(q.questionId.toString()) === q.correctAnswer ? q.points : 0);
    if (awarded < 0 || awarded > q.points) throw new AppError('Grade exceeds question points', 400, 'VALIDATION_ERROR');
    score += awarded;
  }
  const percentage = totalPoints ? Math.round(score / totalPoints * 100) : 0;
  const result = await QuizResult.findOneAndUpdate({ attempt: attempt._id }, { $set: { score, totalPoints, percentage, passed: percentage >= quiz.passingScorePercent, gradedBy: teacherId, feedback, gradedAt: new Date(), isPublished: true } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  attempt.status = 'GRADED'; await attempt.save();
  return result;
}

export async function getPublishedQuizResult(studentId: string, quizId: string) {
  ensureObjectId(quizId, 'quiz');
  const result = await QuizResult.findOne({ quiz: quizId, student: studentId, isPublished: true }).sort({ gradedAt: -1 });
  if (!result) throw new AppError('Quiz result is not available', 404, 'QUIZ_RESULT_NOT_PUBLISHED');
  return result;
}
