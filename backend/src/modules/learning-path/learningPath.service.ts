import { randomUUID } from 'node:crypto';
import { Course, type CourseLevel } from '../../models/Course.model';
import { CourseModule } from '../../models/CourseModule.model';
import { Enrollment, type EnrollmentStatus } from '../../models/Enrollment.model';
import { Lesson } from '../../models/Lesson.model';
import { QuizAttempt } from '../../models/QuizAttempt.model';
import { QuizResult } from '../../models/QuizResult.model';
import { generateChatCompletion, type LlmChatRequest, type LlmChatResponse } from '../../integrations/llm.client';
import { AppError } from '../../utils/apiResponse';
import { parseLearningPathOutput } from './learningPath.validation';
import type {
  LearningPathDTO,
  LearningPathGenerationInput,
  LearningPhaseDTO,
  RecommendedCourseDTO,
} from './learningPath.types';

export const COURSE_ELIGIBILITY_FILTER = {
  isPublished: true,
  admissionOpen: true,
  status: 'PUBLISHED' as const,
};

export interface CourseCandidate {
  courseId: string;
  title: string;
  category: string;
  level: CourseLevel;
  duration: string;
  description: string;
  outcomes: string[];
  prerequisites: string[];
}

export interface LearningPathStudentContext {
  enrollments: Array<{ courseId: string; status: EnrollmentStatus }>;
  quizAttempts: Array<{
    quizId: string;
    status: string;
    attemptNumber: number;
    submittedAt?: string;
    result?: {
      score: number;
      totalPoints: number;
      percentage: number;
      passed: boolean;
    };
  }>;
  curriculum: Array<{
    courseId: string;
    modules: Array<{
      moduleId: string;
      title: string;
      sortOrder: number;
      lessons: Array<{ lessonId: string; title: string; sortOrder: number; durationMinutes: number }>;
    }>;
  }>;
}

export interface LearningPathService {
  generateLearningPath(input: LearningPathGenerationInput, studentId: string): Promise<LearningPathDTO>;
}

export interface LearningPathServiceDependencies {
  loadEligibleCourses(): Promise<CourseCandidate[]>;
  loadStudentContext(studentId: string, eligibleCourseIds: string[]): Promise<LearningPathStudentContext>;
  generateCompletion(request: LlmChatRequest): Promise<LlmChatResponse>;
}

export interface CurriculumModuleRecord {
  _id: unknown;
  course: unknown;
  title: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface CurriculumLessonRecord {
  _id: unknown;
  course: unknown;
  module: unknown;
  title: string;
  sortOrder: number;
  durationMinutes?: number;
  isPublished: boolean;
}

export async function loadEligibleCourses(): Promise<CourseCandidate[]> {
  const courseRecords = await Course.find(COURSE_ELIGIBILITY_FILTER)
    .select('_id title category level duration description outcomes prerequisites')
    .lean();
  return courseRecords.map((course) => ({
    courseId: String(course._id),
    title: course.title,
    category: course.category,
    level: course.level,
    duration: course.duration,
    description: course.description,
    outcomes: course.outcomes,
    prerequisites: course.prerequisites,
  }));
}

function idOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toString' in value) return String(value);
  return '';
}

export function projectPublishedCurriculum(
  eligibleCourseIds: string[],
  moduleRecords: CurriculumModuleRecord[],
  lessonRecords: CurriculumLessonRecord[]
): LearningPathStudentContext['curriculum'] {
  return eligibleCourseIds.map((courseId) => ({
    courseId,
    modules: moduleRecords
      .filter((module) => module.isPublished && idOf(module.course) === courseId)
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .map((module) => ({
        moduleId: idOf(module._id),
        title: module.title,
        sortOrder: module.sortOrder,
        lessons: lessonRecords
          .filter((lesson) => lesson.isPublished && idOf(lesson.module) === idOf(module._id) && idOf(lesson.course) === courseId)
          .sort((left, right) => left.sortOrder - right.sortOrder)
          .map((lesson) => ({
            lessonId: idOf(lesson._id),
            title: lesson.title,
            sortOrder: lesson.sortOrder,
            durationMinutes: lesson.durationMinutes ?? 0,
          })),
      })),
  }));
}

export async function loadStudentContext(
  studentId: string,
  eligibleCourseIds: string[]
): Promise<LearningPathStudentContext> {
  const [enrollmentRecords, attemptRecords, resultRecords] = await Promise.all([
    Enrollment.find({ student: studentId }).select('course status').lean(),
    QuizAttempt.find({ student: studentId }).select('_id quiz status attemptNumber submittedAt').lean(),
    QuizResult.find({ student: studentId })
      .select('quiz attempt score totalPoints percentage passed')
      .lean(),
  ]);

  const enrollments = enrollmentRecords.map((record) => ({
    courseId: idOf(record.course),
    status: record.status,
  }));
  const resultByAttemptId = new Map<string, {
    quizId: string;
    result: { score: number; totalPoints: number; percentage: number; passed: boolean };
  }>();
  for (const record of resultRecords) {
    const attemptId = idOf(record.attempt);
    if (!attemptId || resultByAttemptId.has(attemptId)) continue;
    resultByAttemptId.set(attemptId, {
      quizId: idOf(record.quiz),
      result: {
        score: record.score,
        totalPoints: record.totalPoints,
        percentage: record.percentage,
        passed: record.passed,
      },
    });
  }

  const quizAttempts = attemptRecords.map((record) => {
    const attemptId = idOf(record._id);
    const quizId = idOf(record.quiz);
    const matchedResult = resultByAttemptId.get(attemptId);
    return {
      quizId,
      status: record.status,
      attemptNumber: record.attemptNumber,
      ...(record.submittedAt ? { submittedAt: record.submittedAt.toISOString() } : {}),
      ...(matchedResult && matchedResult.quizId === quizId ? { result: matchedResult.result } : {}),
    };
  });

  const eligibleCourseIdSet = new Set(eligibleCourseIds);
  const enrolledEligibleCourseIds = [...new Set(
    enrollments
      .filter(({ status }) => status === 'ACTIVE' || status === 'COMPLETED')
      .map(({ courseId }) => courseId)
      .filter((courseId) => eligibleCourseIdSet.has(courseId))
  )];
  if (enrolledEligibleCourseIds.length === 0) {
    return { enrollments, quizAttempts, curriculum: [] };
  }

  const modules = await CourseModule.find({
    course: { $in: enrolledEligibleCourseIds },
    isPublished: true,
  }).select('_id course title sortOrder isPublished').sort({ course: 1, sortOrder: 1 }).lean();
  const moduleIds = modules.map((module) => module._id);
  const lessons = moduleIds.length === 0
    ? []
    : await Lesson.find({
        course: { $in: enrolledEligibleCourseIds },
        module: { $in: moduleIds },
        isPublished: true,
      }).select('_id course module title sortOrder durationMinutes isPublished')
        .sort({ course: 1, module: 1, sortOrder: 1 }).lean();

  const curriculum = projectPublishedCurriculum(
    enrolledEligibleCourseIds,
    modules,
    lessons
  );

  return { enrollments, quizAttempts, curriculum };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateGenerationInput(input: LearningPathGenerationInput): void {
  if (!isString(input.learningGoal) || input.learningGoal.trim().length > 1000) {
    throw new AppError('Learning goal must contain 1 to 1000 characters', 400, 'LEARNING_PATH_INVALID_INPUT');
  }
  if (!Number.isFinite(input.weeklyHours) || input.weeklyHours <= 0) {
    throw new AppError('Weekly available hours must be a positive finite number', 400, 'LEARNING_PATH_INVALID_INPUT');
  }
  if (!Array.isArray(input.skills) || input.skills.length > 50 || !input.skills.every((skill) =>
    isRecord(skill) && isString(skill.name) && ['beginner', 'intermediate', 'advanced'].includes(skill.level)
  )) {
    throw new AppError('Skills must be a list of valid named skill levels', 400, 'LEARNING_PATH_INVALID_INPUT');
  }
  if (!Array.isArray(input.interests) || input.interests.length > 50 || !input.interests.every(isString)) {
    throw new AppError('Interests must be a list of non-empty strings', 400, 'LEARNING_PATH_INVALID_INPUT');
  }
}

export function createLearningPathService(
  dependencies: LearningPathServiceDependencies = {
    loadEligibleCourses,
    loadStudentContext,
    generateCompletion: generateChatCompletion,
  }
): LearningPathService {
  return {
    async generateLearningPath(input, studentId): Promise<LearningPathDTO> {
      validateGenerationInput(input);
      const candidates = await dependencies.loadEligibleCourses();
      const studentContext = await dependencies.loadStudentContext(
        studentId,
        candidates.map(({ courseId }) => courseId)
      );

      const completion = await dependencies.generateCompletion({
        messages: [
          {
            role: 'system',
            content: [
              'Create a practical learning roadmap as JSON only.',
              'Use this shape: {"estimatedDuration":"...","phases":[{"title":"...","description":"...","estimatedDuration":"...","objectives":[{"description":"..."}],"courseRecommendations":[{"courseId":"...","reason":"..."}]}]}.',
              'Recommend courses only by copying courseId values from the supplied published course catalog. Never invent or alter course details.',
              'If no supplied course fits a phase, return an empty courseRecommendations array.',
              'Enrollment status is not lesson completion. Do not infer lesson progress or completed lessons from enrollment or quiz results.',
            ].join(' '),
          },
          {
            role: 'user',
            content: JSON.stringify({ learner: input, studentContext, publishedCourseCatalog: candidates }),
          },
        ],
        temperature: 0.2,
        maxTokens: 1600,
      });

      const roadmap = parseLearningPathOutput(completion.content);
      const coursesById = new Map(candidates.map((course) => [course.courseId, course]));
      const phases: LearningPhaseDTO[] = roadmap.phases.map((phase) => {
        const seenCourseIds = new Set<string>();
        const recommendedCourses: RecommendedCourseDTO[] = phase.courseRecommendations.flatMap(({ courseId, reason }) => {
          if (seenCourseIds.has(courseId)) return [];
          seenCourseIds.add(courseId);
          const course = coursesById.get(courseId);
          return course
            ? [{ courseId: course.courseId, title: course.title, category: course.category, level: course.level, duration: course.duration, reason }]
            : [];
        });
        return {
          order: phase.order,
          title: phase.title,
          description: phase.description,
          objectives: phase.objectives,
          estimatedDuration: phase.estimatedDuration,
          recommendedCourses,
        };
      });

      return {
        learningPathId: randomUUID(),
        learningGoal: input.learningGoal,
        phases,
        estimatedDuration: roadmap.estimatedDuration,
      };
    },
  };
}

const defaultLearningPathService = createLearningPathService();

export function generateLearningPath(
  input: LearningPathGenerationInput,
  studentId: string
): Promise<LearningPathDTO> {
  return defaultLearningPathService.generateLearningPath(input, studentId);
}
