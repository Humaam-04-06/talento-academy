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
  options: string[];
  correctAnswer: string;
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
    const options = (question.options ?? []).map((option) => option.trim()).filter(Boolean);
    const correctAnswer = question.correctAnswer?.trim();
    if (!question.prompt?.trim() || options.length < 2 || !correctAnswer || !options.includes(correctAnswer)) {
      throw new AppError('Each question needs a prompt, at least two options, and a matching correct answer', 400, 'VALIDATION_ERROR');
    }
    return {
      prompt: question.prompt.trim(),
      type: 'MCQ' as const,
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
  if (!Array.isArray(answers) || answers.length === 0) {
    throw new AppError('Submit an answer for each question', 400, 'VALIDATION_ERROR');
  }

  const answerMap = new Map(answers.map((item) => [item.questionId, item.answer]));
  let score = 0;
  let totalPoints = 0;
  const questionResults = questions.map((question) => {
    const selected = (answerMap.get(question._id.toString()) ?? '').trim();
    const isCorrect = selected === question.correctAnswer;
    totalPoints += question.points;
    if (isCorrect) score += question.points;
    return {
      questionId: question._id.toString(),
      prompt: question.prompt,
      selectedAnswer: selected,
      correctAnswer: question.correctAnswer,
      isCorrect,
      pointsEarned: isCorrect ? question.points : 0,
      pointsPossible: question.points,
    };
  });

  const previousAttempts = await QuizAttempt.countDocuments({ quiz: quizId, student: studentId });
  const attempt = await QuizAttempt.create({
    quiz: quizId,
    student: studentId,
    attemptNumber: previousAttempts + 1,
    status: 'GRADED',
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
    submittedAt: new Date(),
  });

  const percentage = totalPoints === 0 ? 0 : Math.round((score / totalPoints) * 100);
  const quiz = await Quiz.findById(quizId);
  const result = await QuizResult.create({
    attempt: attempt._id,
    quiz: quizId,
    student: studentId,
    score,
    totalPoints,
    percentage,
    passed: percentage >= (quiz?.passingScorePercent ?? 60),
  });

  return {
    quizId: quizView.id,
    title: quizView.title,
    score,
    totalPoints,
    percentage,
    passed: result.passed,
    questionResults,
  };
}
