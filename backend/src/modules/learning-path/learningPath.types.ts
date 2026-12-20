import type { CourseLevel } from '../../models/Course.model';

export interface LearningPathSkill {
  name: string;
  level: CourseLevel;
}

export interface LearningPathGenerationInput {
  learningGoal: string;
  skills: LearningPathSkill[];
  interests: string[];
  weeklyHours: number;
}

export interface LearningObjective {
  description: string;
}

export interface RecommendedCourseDTO {
  courseId: string;
  title: string;
  category: string;
  level: CourseLevel;
  duration: string;
  reason: string;
}

export interface LearningPhaseDTO {
  order: number;
  title: string;
  description: string;
  objectives: LearningObjective[];
  estimatedDuration: string;
  recommendedCourses: RecommendedCourseDTO[];
}

export interface LearningPathDTO {
  learningPathId: string;
  learningGoal: string;
  phases: LearningPhaseDTO[];
  estimatedDuration: string;
}

export type LearningProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface LearningPhaseProgressDTO {
  phaseOrder: number;
  status: LearningProgressStatus;
  progressPercent: number;
}

export interface LearningPathProgressDTO {
  learningPathId: string;
  phases: LearningPhaseProgressDTO[];
  overallProgressPercent: number;
}
