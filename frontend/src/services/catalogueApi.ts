import { apiRequest } from '@/services/api';
import type { Course, Mentor, Workshop } from '@/types/catalogue';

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

function normalizeCourse(item: Course & { _id?: string; modules?: Course['publicCurriculum']; curriculum?: Course['publicCurriculum'] }): Course {
  const normalized = normalizeId(item);
  return {
    ...normalized,
    publicCurriculum: item.publicCurriculum ?? item.modules ?? item.curriculum,
  };
}

export async function fetchCourses(): Promise<Course[]> {
  const data = await apiRequest<unknown>('/api/courses');
  return asArray<Course & { _id?: string }>(data)
    .map((item) => normalizeCourse(item))
    .filter((item) => item.isPublished !== false && item.admissionOpen !== false);
}

export async function fetchCourse(id: string): Promise<Course> {
  const data = await apiRequest<Course & { _id?: string }>(`/api/courses/${id}`);
  return normalizeCourse(data);
}

export async function fetchWorkshops(): Promise<Workshop[]> {
  const data = await apiRequest<unknown>('/api/workshops');
  return asArray<Record<string, unknown>>(data)
    .filter((item) => item.isPublished !== false)
    .map((item) => {
      const schedule = item.schedule as { startDate?: string; timeSlot?: string } | undefined;
      const start = schedule?.startDate ? new Date(schedule.startDate).toLocaleDateString() : 'Schedule pending';
      return {
        id: String(item.id ?? item._id ?? ''),
        title: String(item.title ?? ''),
        description: String(item.description ?? ''),
        format: (item.format as Workshop['format']) ?? 'online',
        scheduleLabel: schedule?.timeSlot ? `${start} · ${schedule.timeSlot}` : start,
      };
    });
}

export async function fetchMentors(): Promise<Mentor[]> {
  const data = await apiRequest<unknown>('/api/mentors');
  return asArray<Mentor & { _id?: string; isApproved?: boolean; approved?: boolean; isPublished?: boolean }>(data)
    .map((item) => normalizeId(item))
    .filter((item) => item.isApproved !== false && item.approved !== false && item.isPublished !== false);
}
