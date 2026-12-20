import { randomUUID } from 'node:crypto';
import { Course } from '../../models/Course.model';
import type { CourseLevel } from '../../models/Course.model';
import type {
  LearningPathDTO,
  LearningPathGenerationInput,
  LearningPhaseDTO,
  RecommendedCourseDTO,
} from './learningPath.types';
import { generateChatCompletion } from '../../integrations/llm.client';
import { AppError } from '../../utils/apiResponse';

interface CourseCandidate {
  courseId: string;
  title: string;
  category: string;
  level: CourseLevel;
  duration: string;
  description: string;
  outcomes: string[];
  prerequisites: string[];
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

function parseRoadmap(content: string): {
  estimatedDuration: string;
  phases: Array<Omit<LearningPhaseDTO, 'recommendedCourses'> & { courseRecommendations: Array<{ courseId: string; reason: string }> }>;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new AppError('The AI returned invalid learning path JSON', 502, 'LEARNING_PATH_INVALID_AI_RESPONSE');
  }

  if (!isRecord(parsed) || !isString(parsed.estimatedDuration) || !Array.isArray(parsed.phases) || parsed.phases.length === 0) {
    throw new AppError('The AI returned an incomplete learning path', 502, 'LEARNING_PATH_INVALID_AI_RESPONSE');
  }

  const phases: Array<Omit<LearningPhaseDTO, 'recommendedCourses'> & { courseRecommendations: Array<{ courseId: string; reason: string }> }> = [];
  for (const [index, value] of parsed.phases.entries()) {
    if (!isRecord(value) || !isString(value.title) || !isString(value.description) || !isString(value.estimatedDuration) || !Array.isArray(value.objectives) || !Array.isArray(value.courseRecommendations)) {
      throw new AppError('The AI returned an invalid learning phase', 502, 'LEARNING_PATH_INVALID_AI_RESPONSE');
    }
    const objectives = value.objectives.map((objective: unknown) => {
      if (!isRecord(objective) || !isString(objective.description)) {
        throw new AppError('The AI returned an invalid learning objective', 502, 'LEARNING_PATH_INVALID_AI_RESPONSE');
      }
      return { description: objective.description.trim() };
    });
    const courseRecommendations = value.courseRecommendations.map((recommendation: unknown) => {
      if (!isRecord(recommendation) || !isString(recommendation.courseId) || !isString(recommendation.reason)) {
        throw new AppError('The AI returned an invalid course recommendation', 502, 'LEARNING_PATH_INVALID_AI_RESPONSE');
      }
      return { courseId: recommendation.courseId.trim(), reason: recommendation.reason.trim() };
    });
    phases.push({
      order: index + 1,
      title: value.title.trim(),
      description: value.description.trim(),
      objectives,
      estimatedDuration: value.estimatedDuration.trim(),
      courseRecommendations,
    });
  }

  return { estimatedDuration: parsed.estimatedDuration.trim(), phases };
}

export async function generateLearningPath(
  input: LearningPathGenerationInput
): Promise<LearningPathDTO> {
  validateGenerationInput(input);
  const courseRecords = await Course.find({ isPublished: true })
    .select('_id title category level duration description outcomes prerequisites')
    .lean();
  const candidates: CourseCandidate[] = courseRecords.map((course) => ({
    courseId: String(course._id),
    title: course.title,
    category: course.category,
    level: course.level,
    duration: course.duration,
    description: course.description,
    outcomes: course.outcomes,
    prerequisites: course.prerequisites,
  }));

  const completion = await generateChatCompletion({
    messages: [
      {
        role: 'system',
        content: [
          'Create a practical learning roadmap as JSON only.',
          'Use this shape: {"estimatedDuration":"...","phases":[{"title":"...","description":"...","estimatedDuration":"...","objectives":[{"description":"..."}],"courseRecommendations":[{"courseId":"...","reason":"..."}]}]}.',
          'Recommend courses only by copying courseId values from the supplied published course catalog. Never invent or alter course details.',
          'If no supplied course fits a phase, return an empty courseRecommendations array.',
        ].join(' '),
      },
      {
        role: 'user',
        content: JSON.stringify({ learner: input, publishedCourseCatalog: candidates }),
      },
    ],
    temperature: 0.2,
    maxTokens: 1600,
  });

  const roadmap = parseRoadmap(completion.content);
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
}
