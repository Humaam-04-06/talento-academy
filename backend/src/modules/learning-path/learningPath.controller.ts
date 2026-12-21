import type { Request, Response } from 'express';
import type { CourseLevel } from '../../models/Course.model';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import { generateLearningPath as generateLearningPathService, type LearningPathService } from './learningPath.service';
import type { LearningPathGenerationInput, LearningPathSkill } from './learningPath.types';

const MAX_LEARNING_GOAL_CHARACTERS = 1000;
const MAX_PROFILE_ITEMS = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isCourseLevel(value: unknown): value is CourseLevel {
  return value === 'beginner' || value === 'intermediate' || value === 'advanced';
}

function isLearningPathSkill(value: unknown): value is LearningPathSkill {
  return isRecord(value) && isNonEmptyString(value.name) && isCourseLevel(value.level);
}

function parseGenerationInput(body: unknown): LearningPathGenerationInput | undefined {
  if (!isRecord(body)) return undefined;

  const { learningGoal, skills, interests, weeklyHours } = body;
  if (
    !isNonEmptyString(learningGoal) ||
    learningGoal.trim().length > MAX_LEARNING_GOAL_CHARACTERS ||
    !Array.isArray(skills) ||
    skills.length > MAX_PROFILE_ITEMS ||
    !skills.every(isLearningPathSkill) ||
    !Array.isArray(interests) ||
    interests.length > MAX_PROFILE_ITEMS ||
    !interests.every(isNonEmptyString) ||
    typeof weeklyHours !== 'number' ||
    !Number.isFinite(weeklyHours) ||
    weeklyHours <= 0
  ) {
    return undefined;
  }

  return {
    learningGoal: learningGoal.trim(),
    skills: skills.map((skill) => ({ name: skill.name.trim(), level: skill.level })),
    interests: interests.map((interest) => interest.trim()),
    weeklyHours,
  };
}

export function createLearningPathController(service: LearningPathService) {
  return async function generateLearningPath(req: Request, res: Response): Promise<Response> {
    const input = parseGenerationInput(req.body);
    if (!input) {
      return sendError(
        res,
        400,
        'Provide a learning goal, valid skills and interests arrays, and positive weekly hours',
        'VALIDATION_ERROR'
      );
    }

    try {
      if (!req.user) throw new AppError('Authentication is required', 401, 'AUTH_REQUIRED');
      const learningPath = await service.generateLearningPath(input, req.user.id);
      return sendSuccess(res, 200, learningPath);
    } catch (error) {
      if (error instanceof AppError) {
        return sendError(res, error.statusCode, error.message, error.code);
      }
      console.error('[learningPath.generateLearningPath] Unexpected error:', error);
      return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
    }
  };
}

export const generateLearningPath = createLearningPathController({
  generateLearningPath: generateLearningPathService,
});
