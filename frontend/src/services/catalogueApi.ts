import { apiRequest } from '@/services/api';
import type { Course, CourseCurriculumModule, Mentor, Workshop } from '@/types/catalogue';

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.items)) return record.items as T[];
    if (Array.isArray(record.courses)) return record.courses as T[];
    if (Array.isArray(record.workshops)) return record.workshops as T[];
    if (Array.isArray(record.mentors)) return record.mentors as T[];
  }
  return [];
}

function normalizeId<T extends { id?: string; _id?: string }>(item: T): T & { id: string } {
  return { ...item, id: item.id ?? item._id ?? '' };
}

function mapPublicCurriculum(payload: {
  modules?: Array<{ _id?: string; id?: string; title?: string; sortOrder?: number; isPublished?: boolean }>;
  lessons?: Array<{
    _id?: string;
    module?: string;
    title?: string;
    sortOrder?: number;
    isPublished?: boolean;
  }>;
}): CourseCurriculumModule[] {
  const modules = (payload.modules ?? [])
    .filter((module) => module.isPublished !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const lessons = (payload.lessons ?? []).filter((lesson) => lesson.isPublished !== false);

  return modules.map((module, index) => {
    const moduleId = String(module.id ?? module._id ?? '');
    const moduleLessons = lessons
      .filter((lesson) => String(lesson.module) === moduleId)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return {
      title: module.title ?? `Module ${index + 1}`,
      order: module.sortOrder ?? index + 1,
      topics: [
        {
          title: 'Lessons',
          order: 1,
          lessons: moduleLessons.map((lesson, lessonIndex) => ({
            title: lesson.title ?? `Lesson ${lessonIndex + 1}`,
            order: lesson.sortOrder ?? lessonIndex + 1,
          })),
        },
      ],
    };
  });
}

function normalizeCourse(
  item: Course & {
    _id?: string;
    modules?: Course['publicCurriculum'];
    curriculum?: Course['publicCurriculum'];
  }
): Course {
  const normalized = normalizeId(item);
  return {
    ...normalized,
    publicCurriculum: item.publicCurriculum ?? item.modules ?? item.curriculum,
  };
}

export async function fetchCourses(): Promise<Course[]> {
  const data = await apiRequest<unknown>('/api/courses/public');
  return asArray<Course & { _id?: string }>(data)
    .map((item) => normalizeCourse(item))
    .filter((item) => item.isPublished !== false && item.admissionOpen !== false);
}

export async function fetchCourse(id: string): Promise<Course> {
  const data = await apiRequest<
    | (Course & { _id?: string })
    | {
        course: Course & { _id?: string };
        modules?: Array<{ _id?: string; title?: string; sortOrder?: number; isPublished?: boolean }>;
        lessons?: Array<{ module?: string; title?: string; sortOrder?: number; isPublished?: boolean }>;
      }
  >(`/api/courses/public/${id}`);

  if (data && typeof data === 'object' && 'course' in data) {
    const course = normalizeCourse(data.course);
    return {
      ...course,
      publicCurriculum: mapPublicCurriculum(data),
    };
  }

  return normalizeCourse(data as Course & { _id?: string });
}

export async function fetchWorkshops(): Promise<Workshop[]> {
  const data = await apiRequest<unknown>('/api/workshops');
  return asArray<Record<string, unknown>>(data)
    .filter((item) => item.isPublished !== false)
    .map((item) => {
      const schedule = item.schedule as
        | { startDate?: string; endDate?: string; timeSlot?: string; timezone?: string }
        | undefined;
      const mentor = item.mentor as { name?: string; expertise?: string[] } | string | undefined;
      const start = schedule?.startDate ? new Date(schedule.startDate) : null;
      const end = schedule?.endDate ? new Date(schedule.endDate) : null;
      const startLabel = start && !Number.isNaN(start.getTime()) ? start.toLocaleDateString() : 'Schedule pending';
      const endLabel = end && !Number.isNaN(end.getTime()) ? end.toLocaleDateString() : '';
      const dateLabel = endLabel && endLabel !== startLabel ? `${startLabel} – ${endLabel}` : startLabel;
      const timeLabel = [schedule?.timeSlot, schedule?.timezone].filter(Boolean).join(' · ') || 'Time to be announced';
      const mentorName = typeof mentor === 'object' && mentor?.name ? mentor.name : 'Academy mentor';
      const mentorExpertise = typeof mentor === 'object' && Array.isArray(mentor.expertise) ? mentor.expertise : [];
      return {
        id: String(item.id ?? item._id ?? ''),
        title: String(item.title ?? ''),
        description: String(item.description ?? ''),
        format: (item.format as Workshop['format']) ?? 'online',
        scheduleLabel: schedule?.timeSlot ? `${dateLabel} · ${schedule.timeSlot}` : dateLabel,
        dateLabel,
        timeLabel,
        mentorName,
        mentorExpertise,
      };
    });
}

export async function fetchMentors(): Promise<Mentor[]> {
  const data = await apiRequest<unknown>('/api/mentors');
  return asArray<Mentor & { _id?: string; isApproved?: boolean; approved?: boolean; isPublished?: boolean }>(data)
    .map((item) => normalizeId(item))
    .filter((item) => item.isApproved !== false && item.approved !== false && item.isPublished !== false);
}
