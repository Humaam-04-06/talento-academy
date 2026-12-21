import { AppError } from '../../utils/apiResponse';
import type { LearningObjective } from './learningPath.types';

export interface LearningPathCourseRecommendation {
  courseId: string;
  reason: string;
}

export interface LearningPathOutputPhase {
  order: number;
  title: string;
  description: string;
  objectives: LearningObjective[];
  estimatedDuration: string;
  courseRecommendations: LearningPathCourseRecommendation[];
}

export interface LearningPathOutput {
  estimatedDuration: string;
  phases: LearningPathOutputPhase[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function invalidOutput(message: string): AppError {
  return new AppError(message, 502, 'LEARNING_PATH_INVALID_AI_RESPONSE');
}

/** Parse and validate the structured roadmap returned by the LLM. */
export function parseLearningPathOutput(content: string): LearningPathOutput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw invalidOutput('The AI returned invalid learning path JSON');
  }

  if (
    !isRecord(parsed) ||
    !isNonEmptyString(parsed.estimatedDuration) ||
    !Array.isArray(parsed.phases) ||
    parsed.phases.length === 0
  ) {
    throw invalidOutput('The AI returned an incomplete learning path');
  }

  const phases = parsed.phases.map((value: unknown, index: number): LearningPathOutputPhase => {
    if (
      !isRecord(value) ||
      !isNonEmptyString(value.title) ||
      !isNonEmptyString(value.description) ||
      !isNonEmptyString(value.estimatedDuration) ||
      !Array.isArray(value.objectives) ||
      value.objectives.length === 0 ||
      !Array.isArray(value.courseRecommendations)
    ) {
      throw invalidOutput('The AI returned an invalid learning phase');
    }

    const objectives = value.objectives.map((objective: unknown): LearningObjective => {
      if (!isRecord(objective) || !isNonEmptyString(objective.description)) {
        throw invalidOutput('The AI returned an invalid learning objective');
      }
      return { description: objective.description.trim() };
    });

    const courseRecommendations = value.courseRecommendations.map(
      (recommendation: unknown): LearningPathCourseRecommendation => {
        if (
          !isRecord(recommendation) ||
          !isNonEmptyString(recommendation.courseId) ||
          !isNonEmptyString(recommendation.reason)
        ) {
          throw invalidOutput('The AI returned an invalid course recommendation');
        }
        return {
          courseId: recommendation.courseId.trim(),
          reason: recommendation.reason.trim(),
        };
      }
    );

    return {
      order: index + 1,
      title: value.title.trim(),
      description: value.description.trim(),
      objectives,
      estimatedDuration: value.estimatedDuration.trim(),
      courseRecommendations,
    };
  });

  return {
    estimatedDuration: parsed.estimatedDuration.trim(),
    phases,
  };
}
