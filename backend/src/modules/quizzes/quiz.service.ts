import mongoose from 'mongoose';
import { generateChatCompletion } from '../../integrations/llm.client';
import { CourseModule } from '../../models/CourseModule.model';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { Enrollment } from '../../models/Enrollment.model';
import { LearningMaterial } from '../../models/LearningMaterial.model';
import { Lesson } from '../../models/Lesson.model';
import { Quiz } from '../../models/Quiz.model';
import { QuizAttempt } from '../../models/QuizAttempt.model';
import { QuizQuestion } from '../../models/QuizQuestion.model';
import { QuizResult } from '../../models/QuizResult.model';
import { User } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';
import { createQuizGenerationService } from '../assessment/assessment-generation/quizGeneration.service';

let expirationWorker: NodeJS.Timeout | undefined;
function startQuizExpirationWorker(): void {
  if (expirationWorker) return;
  expirationWorker = setInterval(() => {
    void autoSubmitExpiredQuizAttempts().catch((error: unknown) => {
      console.error('[quizzes.expirationWorker] Failed to submit expired attempts:', error);
    });
  }, 1000);
  expirationWorker.unref();
}

mongoose.connection.on('connected', startQuizExpirationWorker);
if (mongoose.connection.readyState === 1) startQuizExpirationWorker();

export interface QuizQuestionInput {
  id?: string;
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
    module: quiz.module,
    title: quiz.title,
    description: quiz.description ?? '',
    timeLimitMinutes: quiz.timeLimitMinutes,
    questionCount: quiz.questionCount ?? questions.length,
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
    const quizzes = await Quiz.find({ createdBy: userId }).populate('course', 'title').populate('module', 'title').sort({ createdAt: -1 });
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
      .populate('module', 'title')
      .sort({ createdAt: -1 });
    const questions = await QuizQuestion.find({ quiz: { $in: quizzes.map((quiz) => quiz._id) } });
    const attempts = await QuizAttempt.find({
      student: userId,
      quiz: { $in: quizzes.map((quiz) => quiz._id) },
    }).sort({ createdAt: -1 });
    const results = await QuizResult.find({
      student: userId,
      quiz: { $in: quizzes.map((quiz) => quiz._id) },
    }).sort({ createdAt: -1 });
    return quizzes.map((quiz) => {
      const quizId = quiz._id.toString();
      const attempt = attempts.find((item) => String(item.quiz) === quizId);
      const result = results.find((item) => String(item.quiz) === quizId);
      return {
        ...serializeQuiz(
          quiz,
          questions.filter((question) => String(question.quiz) === quizId),
          false
        ),
        attemptStatus: attempt?.status ?? 'NOT_STARTED',
        warningCount: attempt?.warningCount ?? 0,
        lastResult: result
          ? {
              score: result.score,
              totalPoints: result.totalPoints,
              percentage: result.percentage,
              passed: result.passed,
              cancelled: attempt?.status === 'CANCELLED',
            }
          : null,
      };
    });
  }

  throw new AppError('You do not have permission to view quizzes', 403, 'AUTH_FORBIDDEN');
}

export async function getQuizForUser(quizId: string, userId: string, role: string) {
  ensureObjectId(quizId, 'quiz');
  const quiz = await Quiz.findById(quizId).populate('course', 'title').populate('module', 'title');
  if (!quiz) {
    throw new AppError('Quiz not found', 404, 'QUIZ_NOT_FOUND');
  }

  if (role === 'teacher') {
    if (String(quiz.createdBy) !== userId) {
      throw new AppError('You can only open quizzes you created', 403, 'AUTH_FORBIDDEN');
    }
  } else   if (role === 'student') {
    const courseId =
      quiz.course && typeof quiz.course === 'object' && '_id' in quiz.course
        ? String((quiz.course as { _id: unknown })._id)
        : String(quiz.course);
    const enrolled = await Enrollment.findOne({
      student: userId,
      course: courseId,
      status: { $in: ['ACTIVE', 'COMPLETED'] },
    });
    if (!quiz.isPublished || !enrolled) {
      throw new AppError('This quiz is not available', 403, 'AUTH_FORBIDDEN');
    }
  } else {
    throw new AppError('You do not have permission to view this quiz', 403, 'AUTH_FORBIDDEN');
  }

  const questions = await QuizQuestion.find({ quiz: quiz._id });
  const serialized = serializeQuiz(quiz, questions, role === 'teacher');
  if (role !== 'student') return serialized;

  const attempt = await QuizAttempt.findOne({ quiz: quiz._id, student: userId }).sort({ createdAt: -1 });
  const result = attempt ? await QuizResult.findOne({ attempt: attempt._id }) : null;
  return {
    ...serialized,
    attemptStatus: attempt?.status ?? 'NOT_STARTED',
    warningCount: attempt?.warningCount ?? 0,
    lastResult: result
      ? {
          score: result.score,
          totalPoints: result.totalPoints,
          percentage: result.percentage,
          passed: result.passed,
          cancelled: attempt?.status === 'CANCELLED',
        }
      : null,
  };
}

function mapDifficulty(value: unknown): 'easy' | 'medium' | 'hard' {
  if (value === 'easy' || value === 'medium' || value === 'hard') return value;
  if (value === 'beginner') return 'easy';
  if (value === 'advanced') return 'hard';
  return 'medium';
}

function generationDifficulty(value: 'easy' | 'medium' | 'hard'): 'beginner' | 'intermediate' | 'advanced' {
  if (value === 'easy') return 'beginner';
  if (value === 'hard') return 'advanced';
  return 'intermediate';
}

function parseJsonObject(content: string): unknown {
  const trimmed = content.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  return JSON.parse(trimmed);
}

export async function listTeacherCourseModules(teacherId: string, courseId: string) {
  ensureObjectId(courseId, 'course');
  if (!(await teacherOwnsCourse(teacherId, courseId))) {
    throw new AppError('You can view modules only for your assigned courses', 403, 'AUTH_FORBIDDEN');
  }
  const modules = await CourseModule.find({ course: courseId }).sort({ sortOrder: 1 });
  return modules.map((module) => ({
    id: module._id.toString(),
    title: module.title,
    description: module.description ?? '',
  }));
}

async function generateModuleQuestions(
  courseId: string,
  moduleId: string,
  questionCount: number,
  difficulty: 'easy' | 'medium' | 'hard'
) {
  ensureObjectId(moduleId, 'module');
  const courseModule = await CourseModule.findOne({ _id: moduleId, course: courseId });
  if (!courseModule) {
    throw new AppError('Selected module does not belong to this course', 400, 'VALIDATION_ERROR');
  }
  const lessons = await Lesson.find({ course: courseId, module: moduleId }).sort({ sortOrder: 1 });
  const materials = await LearningMaterial.find({ course: courseId, module: moduleId }).sort({ createdAt: 1 });
  const learningMaterials = [
    `${courseModule.title}. ${courseModule.description ?? ''}`.trim(),
    ...lessons.map((lesson) => `${lesson.title}. ${lesson.content ?? ''}`.trim()),
    ...materials.map((material) => material.title),
  ]
    .map((item) => item.slice(0, 3500).trim())
    .filter((item) => item.length > 0)
    .slice(0, 10);

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const generated = await createQuizGenerationService().generateQuizDraft({
        courseId,
        moduleId,
        topic: courseModule.title.slice(0, 300),
        learningMaterials: learningMaterials.length > 0 ? learningMaterials : [courseModule.title],
        questionCount,
        difficulty: generationDifficulty(difficulty),
        questionTypes: ['multiple_choice'],
      });

      return generated.questions.map((question, index) => {
        const answerKey = generated.answerKeys[index];
        const correct = question.options.find((option) => option.optionId === answerKey?.correctOptionId);
        return {
          prompt: question.prompt,
          options: question.options.map((option) => option.text),
          correctAnswer: correct?.text ?? question.options[0]?.text ?? '',
          points: question.points,
        };
      });
    } catch (error) {
      lastError = error;
      console.error('[quizzes.generateModuleQuestions] AI generation attempt failed:', error);
    }
  }

  console.error('[quizzes.generateModuleQuestions] Using module fallback questions after AI retries:', lastError);
  return buildFallbackModuleQuestions(
    courseModule.title,
    courseModule.description ?? '',
    lessons.map((lesson) => ({ title: lesson.title, content: lesson.content ?? '' })),
    questionCount
  );
}

function buildFallbackModuleQuestions(
  moduleTitle: string,
  moduleDescription: string,
  lessons: Array<{ title: string; content: string }>,
  questionCount: number
): QuizQuestionInput[] {
  const facts = [
    { topic: moduleTitle, answer: moduleDescription.trim() || `${moduleTitle} covers the core ideas of this module.` },
    ...lessons.map((lesson) => ({
      topic: lesson.title,
      answer: lesson.content.trim().slice(0, 140) || `${lesson.title} is taught in this module.`,
    })),
  ];
  return Array.from({ length: questionCount }, (_, index) => {
    const fact = facts[index % facts.length] ?? facts[0];
    const distractors = facts
      .filter((item) => item.topic !== fact.topic)
      .map((item) => item.answer)
      .filter((answer, answerIndex, list) => answer !== fact.answer && list.indexOf(answer) === answerIndex)
      .slice(0, 3);
    while (distractors.length < 3) {
      distractors.push(`This option is not part of ${moduleTitle}.`);
    }
    return {
      prompt: `Which statement matches "${fact.topic}"?`,
      options: [fact.answer, ...distractors],
      correctAnswer: fact.answer,
      points: 1,
    };
  });
}

export async function createTeacherQuiz(
  teacherId: string,
  input: {
    courseId: string;
    moduleId?: string;
    title: string;
    description?: string;
    difficulty?: 'easy' | 'medium' | 'hard' | 'beginner' | 'intermediate' | 'advanced';
    questionCount?: number;
    timeLimitMinutes?: number;
    passingScorePercent?: number;
    isPublished?: boolean;
    questions?: QuizQuestionInput[];
  }
) {
  ensureObjectId(input.courseId, 'course');
  if (!(await teacherOwnsCourse(teacherId, input.courseId))) {
    throw new AppError('You can add quizzes only for your assigned courses', 403, 'AUTH_FORBIDDEN');
  }
  if (!input.title?.trim()) {
    throw new AppError('Quiz title is required', 400, 'VALIDATION_ERROR');
  }

  const difficulty = mapDifficulty(input.difficulty);
  const timeLimitMinutes = Number(input.timeLimitMinutes);
  if (!Number.isInteger(timeLimitMinutes) || timeLimitMinutes < 1 || timeLimitMinutes > 180) {
    throw new AppError('Time duration must be an integer from 1 to 180 minutes', 400, 'VALIDATION_ERROR');
  }

  let questions = Array.isArray(input.questions) ? input.questions : [];
  const questionCount = Number(input.questionCount ?? questions.length);
  if (!input.moduleId) {
    throw new AppError('Select a course module', 400, 'VALIDATION_ERROR');
  }
  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 20) {
    throw new AppError('MCQ count must be an integer from 1 to 20', 400, 'VALIDATION_ERROR');
  }
  if (questions.length === 0) {
    questions = await generateModuleQuestions(input.courseId, input.moduleId, questionCount, difficulty);
  }
  if (questions.length !== questionCount) {
    throw new AppError(`Add exactly ${questionCount} MCQs`, 400, 'VALIDATION_ERROR');
  }

  const generatedByAi = !input.questions || input.questions.length === 0;
  const normalizedQuestions = questions.map((question, index) => {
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
      source: (generatedByAi ? 'AI_GENERATED' : 'MANUAL') as 'MANUAL' | 'AI_GENERATED',
      sortOrder: index,
    };
  });

  const quiz = await Quiz.create({
    course: input.courseId,
    module: input.moduleId,
    createdBy: teacherId,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    difficulty,
    timeLimitMinutes,
    questionCount,
    passingScorePercent: input.passingScorePercent ?? 60,
    source: generatedByAi ? 'AI_GENERATED' : 'MANUAL',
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
  updates: { title?: string; description?: string; isPublished?: boolean; questions?: QuizQuestionInput[] }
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
  if (updates.questions !== undefined) {
    if (!Array.isArray(updates.questions) || updates.questions.length === 0) {
      throw new AppError('At least one quiz question is required', 400, 'VALIDATION_ERROR');
    }
    const current = await QuizQuestion.find({ quiz: quiz._id }).sort({ sortOrder: 1 });
    for (const [index, input] of updates.questions.entries()) {
      const question = input.id
        ? current.find((item) => item._id.toString() === input.id)
        : current[index];
      if (!question) throw new AppError('Question does not belong to this quiz', 400, 'VALIDATION_ERROR');
      const type = input.type ?? question.type;
      const options = input.options?.map((option) => option.trim()).filter(Boolean) ?? question.options;
      const correctAnswer = input.correctAnswer?.trim() ?? question.correctAnswer;
      if (!input.prompt?.trim() || (type !== 'SHORT_ANSWER' && (options.length < 2 || !correctAnswer || !options.includes(correctAnswer))) || (type === 'TRUE_FALSE' && !['true', 'false'].includes(correctAnswer.toLowerCase()))) {
        throw new AppError('Question fields are invalid', 400, 'VALIDATION_ERROR');
      }
      question.prompt = input.prompt.trim();
      question.type = type;
      question.options = options;
      question.correctAnswer = correctAnswer;
      question.points = input.points && input.points > 0 ? input.points : question.points;
      question.sortOrder = index;
      question.version += 1;
      await question.save();
    }
  }
  await quiz.save();
  return getQuizForUser(quizId, teacherId, 'teacher');
}

function remainingSeconds(startedAt: Date, timeLimitMinutes?: number): number | null {
  if (!timeLimitMinutes) return null;
  const endsAt = startedAt.getTime() + timeLimitMinutes * 60_000;
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

async function finishedAttempt(studentId: string, quizId: string) {
  return QuizAttempt.findOne({
    quiz: quizId,
    student: studentId,
    status: { $in: ['GRADED', 'SUBMITTED', 'CANCELLED'] },
  }).sort({ createdAt: -1 });
}

async function autoSubmitAttempt(attempt: InstanceType<typeof QuizAttempt>): Promise<void> {
  if (attempt.status !== 'IN_PROGRESS' || !attempt.expiresAt || attempt.expiresAt.getTime() > Date.now()) return;
  const needsReview = attempt.questionSnapshots.some((question) => question.type === 'SHORT_ANSWER');
  attempt.status = needsReview ? 'SUBMITTED' : 'GRADED';
  attempt.submittedAt = new Date();
  attempt.autoSubmittedAt = new Date();
  await attempt.save();

  const saved = new Map(attempt.answers.map((answer) => [answer.questionId.toString(), answer.answer.trim()]));
  let totalPoints = 0;
  let objectiveScore = 0;
  for (const question of attempt.questionSnapshots) {
    totalPoints += question.points;
    if (question.type !== 'SHORT_ANSWER' && saved.get(question.questionId.toString()) === question.correctAnswer) {
      objectiveScore += question.points;
    }
  }
  const quiz = await Quiz.findById(attempt.quiz);
  const percentage = totalPoints ? Math.round((objectiveScore / totalPoints) * 100) : 0;
  await QuizResult.findOneAndUpdate(
    { attempt: attempt._id },
    { $setOnInsert: {
      attempt: attempt._id,
      quiz: attempt.quiz,
      student: attempt.student,
      score: objectiveScore,
      totalPoints,
      percentage,
      passed: !needsReview && percentage >= (quiz?.passingScorePercent ?? 60),
      isPublished: !needsReview,
    } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

async function autoSubmitExpiredQuizAttempts(): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  const attempts = await QuizAttempt.find({ status: 'IN_PROGRESS', expiresAt: { $lte: new Date() } }).limit(100);
  for (const attempt of attempts) await autoSubmitAttempt(attempt);
}

export async function startStudentQuiz(studentId: string, quizId: string) {
  const quizView = await getQuizForUser(quizId, studentId, 'student');
  const quiz = await Quiz.findById(quizId);
  if (await finishedAttempt(studentId, quizId)) {
    throw new AppError('You can attend this quiz only once', 409, 'QUIZ_ALREADY_ATTEMPTED');
  }

  let attempt = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' }).sort({ createdAt: -1 });
  if (!attempt) {
    const questions = await QuizQuestion.find({ quiz: quizId });
    attempt = await QuizAttempt.create({
      quiz: quizId,
      student: studentId,
      attemptNumber: 1,
      status: 'IN_PROGRESS',
      warningCount: 0,
      questionSnapshots: questions.map((question) => ({
        questionId: question._id,
        version: question.version,
        prompt: question.prompt,
        type: question.type,
        options: question.options,
        correctAnswer: question.correctAnswer,
        points: question.points,
      })),
      answers: [],
      startedAt: new Date(),
      expiresAt: quiz?.timeLimitMinutes
        ? new Date(Date.now() + quiz.timeLimitMinutes * 60_000)
        : undefined,
    });
  }

  return {
    attemptId: attempt._id.toString(),
    quizId: quizView.id,
    startedAt: attempt.startedAt,
    timeLimitMinutes: quiz?.timeLimitMinutes ?? null,
    remainingSeconds: remainingSeconds(attempt.startedAt, quiz?.timeLimitMinutes),
    warningCount: attempt.warningCount ?? 0,
  };
}

async function saveCancelledResult(studentId: string, quizId: string, attempt: InstanceType<typeof QuizAttempt>) {
  const questions = await QuizQuestion.find({ quiz: quizId });
  const totalPoints = questions.reduce((sum, question) => sum + question.points, 0);
  attempt.status = 'CANCELLED';
  attempt.submittedAt = new Date();
  await attempt.save();

  const existing = await QuizResult.findOne({ attempt: attempt._id });
  if (existing) return existing;

  return QuizResult.create({
    attempt: attempt._id,
    quiz: quizId,
    student: studentId,
    score: 0,
    totalPoints,
    percentage: 0,
    passed: false,
    feedback: 'Quiz cancelled after three screen-leave warnings.',
  });
}

export async function recordStudentQuizWarning(studentId: string, quizId: string) {
  await getQuizForUser(quizId, studentId, 'student');
  const attempt = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' }).sort({ createdAt: -1 });
  if (!attempt) {
    throw new AppError('Start the quiz before a warning can be recorded', 400, 'QUIZ_NOT_STARTED');
  }

  attempt.warningCount = Math.min(3, (attempt.warningCount ?? 0) + 1);
  await attempt.save();

  if (attempt.warningCount >= 3) {
    const result = await saveCancelledResult(studentId, quizId, attempt);
    return {
      warningCount: 3,
      cancelled: true,
      score: result.score,
      totalPoints: result.totalPoints,
      percentage: result.percentage,
    };
  }

  return {
    warningCount: attempt.warningCount,
    cancelled: false,
  };
}

export async function cancelStudentQuiz(studentId: string, quizId: string) {
  await getQuizForUser(quizId, studentId, 'student');
  const attempt = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' }).sort({ createdAt: -1 });
  if (!attempt) {
    throw new AppError('There is no quiz attempt to cancel', 400, 'QUIZ_NOT_STARTED');
  }
  const result = await saveCancelledResult(studentId, quizId, attempt);
  return {
    cancelled: true,
    warningCount: attempt.warningCount,
    score: result.score,
    totalPoints: result.totalPoints,
    percentage: result.percentage,
  };
}

async function gradeAnswersWithAi(
  items: Array<{
    questionId: string;
    prompt: string;
    options: string[];
    selectedAnswer: string;
    correctAnswer: string;
  }>
): Promise<Map<string, boolean>> {
  const fallback = new Map(items.map((item) => [item.questionId, item.selectedAnswer === item.correctAnswer]));
  try {
    const completion = await generateChatCompletion({
      messages: [
        {
          role: 'system',
          content:
            'You check multiple-choice quiz answers. Return JSON only: {"results":[{"questionId":"...","isCorrect":true}]}. Mark isCorrect true only when the selected answer matches the correct answer. Do not award credit for a different option.',
        },
        { role: 'user', content: JSON.stringify({ questions: items }) },
      ],
      temperature: 0,
      maxTokens: Math.max(400, items.length * 80),
    });
    const parsed = parseJsonObject(completion.content);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { results?: unknown }).results)) {
      return fallback;
    }
    const graded = new Map(fallback);
    for (const row of (parsed as { results: Array<{ questionId?: string; isCorrect?: boolean }> }).results) {
      if (typeof row.questionId === 'string' && typeof row.isCorrect === 'boolean' && graded.has(row.questionId)) {
        const item = items.find((entry) => entry.questionId === row.questionId);
        graded.set(row.questionId, Boolean(item && row.isCorrect && item.selectedAnswer === item.correctAnswer));
      }
    }
    return graded;
  } catch {
    return fallback;
  }
}

export async function submitStudentQuiz(
  studentId: string,
  quizId: string,
  answers: Array<{ questionId: string; answer: string }>
) {
  const quizView = await getQuizForUser(quizId, studentId, 'student');
  const questions = await QuizQuestion.find({ quiz: quizId });
  if (!Array.isArray(answers)) {
    throw new AppError('Submit the quiz answers', 400, 'VALIDATION_ERROR');
  }
  if (await finishedAttempt(studentId, quizId)) {
    throw new AppError('You can attend this quiz only once', 409, 'QUIZ_ALREADY_ATTEMPTED');
  }
  const activeAttempt = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' }).sort({ createdAt: -1 });
  if (!activeAttempt) {
    throw new AppError('Start the quiz before submitting answers', 400, 'QUIZ_NOT_STARTED');
  }
  if (activeAttempt.expiresAt && Date.now() >= activeAttempt.expiresAt.getTime()) {
    await saveStudentQuizAnswers(studentId, quizId, []);
    throw new AppError('Quiz time has expired; attempt was submitted automatically', 409, 'QUIZ_TIME_EXPIRED');
  }

  const answerMap = new Map(activeAttempt.answers.map((item) => [item.questionId.toString(), item.answer]));
  for (const item of answers) answerMap.set(item.questionId, item.answer);
  const aiGrades = await gradeAnswersWithAi(
    questions
      .filter((question) => question.type !== 'SHORT_ANSWER')
      .map((question) => {
        const snapshot = activeAttempt.questionSnapshots.find((item) => String(item.questionId) === question._id.toString());
        return ({
        questionId: question._id.toString(),
        prompt: snapshot?.prompt ?? question.prompt,
        options: snapshot?.options ?? question.options,
        selectedAnswer: (answerMap.get(question._id.toString()) ?? '').trim(),
        correctAnswer: snapshot?.correctAnswer ?? question.correctAnswer,
      }); })
  );
  let score = 0;
  let totalPoints = 0;
  const questionResults = questions.map((question) => {
    const snapshot = activeAttempt?.questionSnapshots.find((item) => String(item.questionId) === question._id.toString());
    const points = snapshot?.points ?? question.points;
    const correctAnswer = snapshot?.correctAnswer ?? question.correctAnswer;
    const selected = (answerMap.get(question._id.toString()) ?? '').trim();
    const questionType = snapshot?.type ?? question.type;
    const isCorrect = questionType !== 'SHORT_ANSWER' && aiGrades.get(question._id.toString()) === true;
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

  const subjective = questions.some((question) => (activeAttempt.questionSnapshots.find((item) => String(item.questionId) === question._id.toString())?.type ?? question.type) === 'SHORT_ANSWER');
  const attempt = activeAttempt;
  attempt.status = subjective ? 'SUBMITTED' : 'GRADED';
  attempt.answers = questions.map((question) => ({
    questionId: question._id,
    answer: answerMap.get(question._id.toString()) ?? '',
  }));
  attempt.submittedAt = new Date();
  await attempt.save();

  const percentage = totalPoints === 0 ? 0 : Math.round((score / totalPoints) * 100);
  const quiz = await Quiz.findById(quizId);
  const result = await QuizResult.create({
    attempt: attempt._id,
    quiz: quizId,
    student: studentId,
    score,
    totalPoints,
    percentage,
    passed: !subjective && percentage >= (quiz?.passingScorePercent ?? 60),
    isPublished: !subjective,
    feedback: subjective ? '' : 'Checked by AI against the stored correct answers.',
  });

  return {
    quizId: quizView.id,
    title: quizView.title,
    submitted: true,
    pendingReview: subjective,
    resultPublished: result.isPublished,
    ...(!subjective ? {
      score: result.score,
      totalPoints,
      percentage: result.percentage,
      passed: result.passed,
      gradedBy: 'system',
      questionResults,
    } : {}),
  };
}

/** Autosave answers; when the deadline has passed, persist submission and grade objective items. */
export async function saveStudentQuizAnswers(studentId: string, quizId: string, answers: Array<{questionId:string;answer:string}>) {
  const attempt = await QuizAttempt.findOne({ quiz: quizId, student: studentId, status: 'IN_PROGRESS' });
  if (!attempt) throw new AppError('No in-progress attempt', 404, 'QUIZ_ATTEMPT_NOT_FOUND');
  if (attempt.expiresAt && Date.now() >= attempt.expiresAt.getTime()) {
    await autoSubmitAttempt(attempt);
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

export async function listTeacherQuizResults(teacherId: string) {
  const quizzes = await Quiz.find({ createdBy: teacherId }).populate('course', 'title');
  const quizById = new Map(quizzes.map((quiz) => [quiz._id.toString(), quiz]));
  const results = await QuizResult.find({ quiz: { $in: quizzes.map((quiz) => quiz._id) } })
    .sort({ createdAt: -1 })
    .limit(200);
  const students = await User.find({ _id: { $in: results.map((result) => result.student) } }).select('name email');
  const studentById = new Map(students.map((student) => [student._id.toString(), student]));
  const enrollments = await Enrollment.find({
    student: { $in: results.map((result) => result.student) },
    status: { $in: ['ACTIVE', 'COMPLETED'] },
  })
    .populate('batch', 'name')
    .lean();

  return results.map((result) => {
    const quiz = quizById.get(result.quiz.toString());
    const student = studentById.get(result.student.toString());
    const course = quiz?.course;
    const courseId =
      course && typeof course === 'object' && '_id' in course ? String(course._id) : quiz?.course ? String(quiz.course) : '';
    const enrollment = enrollments.find(
      (item) => String(item.student) === String(result.student) && String(item.course) === courseId
    );
    const batch = enrollment?.batch;
    return {
      id: result._id.toString(),
      quizId: result.quiz.toString(),
      quizTitle: quiz?.title ?? 'Quiz',
      courseId,
      courseTitle: course && typeof course === 'object' && 'title' in course ? String(course.title ?? 'Course') : 'Course',
      batchId: batch && typeof batch === 'object' && '_id' in batch ? String(batch._id) : batch ? String(batch) : '',
      batchName: batch && typeof batch === 'object' && 'name' in batch ? String(batch.name ?? '') : '',
      studentName: student?.name ?? 'Student',
      studentEmail: student?.email ?? '',
      score: result.score,
      totalPoints: result.totalPoints,
      percentage: result.percentage,
      passed: result.passed,
      submittedAt: result.createdAt,
    };
  });
}
