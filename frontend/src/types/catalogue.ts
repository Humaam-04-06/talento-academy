export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';
export type WorkshopFormat = 'online' | 'in-person' | 'hybrid';
export type MentorAvailability = 'available' | 'limited' | 'unavailable';

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  duration: string;
  outcomes: string[];
  prerequisites: string[];
  isPublished?: boolean;
  admissionOpen?: boolean;
  demo?: boolean;
}

export interface Workshop {
  id: string;
  title: string;
  description: string;
  format: WorkshopFormat;
  scheduleLabel: string;
  demo?: boolean;
}

export interface Mentor {
  id: string;
  name: string;
  bio: string;
  expertise: string[];
  availability: MentorAvailability;
  demo?: boolean;
}
