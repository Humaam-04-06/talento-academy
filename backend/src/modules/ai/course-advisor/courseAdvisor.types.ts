export type AiLanguage = 'en' | 'ur';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type PreferredFormat = 'online' | 'in-person' | 'hybrid';
export type ChatRole = 'user' | 'assistant';
export type OfferingType = 'course' | 'workshop';
export type FeedbackRating = 'helpful' | 'not_helpful';

export interface ChatTurn {
  role: ChatRole;
  content: string;
}

export interface CourseAdvisorProfile {
  interests?: string[];
  goal?: string;
  skillLevel?: SkillLevel;
  preferredFormat?: PreferredFormat;
  weeklyHours?: number;
}

export interface CourseAdvisorFeedback {
  recommendationId?: string;
  rating?: FeedbackRating;
  comment?: string;
}

export interface CourseAdvisorRequest {
  message: string;
  language?: AiLanguage;
  conversationId?: string;
  profile?: CourseAdvisorProfile;
  history?: ChatTurn[];
  feedback?: CourseAdvisorFeedback;
}

export interface CourseAdvisorRecommendation {
  id: string;
  offeringType: OfferingType;
  offeringId: string;
  title: string;
  level?: SkillLevel;
  suitabilityScore: number;
  reasons: string[];
  officialPath: string;
}

export interface CourseAdvisorComparisonItem {
  offeringId: string;
  title: string;
  level?: SkillLevel;
  duration?: string;
  format?: PreferredFormat;
}

export interface CourseAdvisorLearningPhase {
  order: number;
  title: string;
  description: string;
  estimatedDuration: string;
  objectives: string[];
}

export interface CourseAdvisorLearningPath {
  learningGoal: string;
  estimatedDuration: string;
  phases: CourseAdvisorLearningPhase[];
}

export interface CourseAdvisorResponseData {
  conversationId: string;
  reply: string;
  profile: CourseAdvisorProfile;
  recommendations: CourseAdvisorRecommendation[];
  comparison: CourseAdvisorComparisonItem[];
  followUpQuestions: string[];
  learningPath?: CourseAdvisorLearningPath;
  disclaimer: string;
}
