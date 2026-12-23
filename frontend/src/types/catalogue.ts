export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';
export type WorkshopFormat = 'online' | 'in-person' | 'hybrid';
export type MentorAvailability = 'available' | 'limited' | 'unavailable';

export interface CourseCurriculumLesson {
  title: string;
  order: number;
}

export interface CourseCurriculumTopic {
  title: string;
  order: number;
  lessons?: CourseCurriculumLesson[];
}

export interface CourseCurriculumModule {
  title: string;
  order: number;
  topics?: CourseCurriculumTopic[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  duration: string;
  thumbnail?: string;
  outcomes: string[];
  prerequisites: string[];
  isPublished?: boolean;
  admissionOpen?: boolean;
  publicCurriculum?: CourseCurriculumModule[];
  demo?: boolean;
}

export interface Workshop {
  id: string;
  title: string;
  description: string;
  format: WorkshopFormat;
  scheduleLabel: string;
  dateLabel: string;
  timeLabel: string;
  mentorName: string;
  mentorExpertise: string[];
  thumbnail?: string;
  demo?: boolean;
}

export interface Mentor {
  id: string;
  name: string;
  bio: string;
  expertise: string[];
  availability: MentorAvailability;
  photo?: string;
  demo?: boolean;
}
