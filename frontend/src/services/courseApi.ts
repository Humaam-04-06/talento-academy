import { apiRequest, authHeaders } from '@/services/api';
import { fetchCourse, fetchCourses } from '@/services/catalogueApi';
import type { Course } from '@/types/catalogue';

export interface AdminCourse extends Course {
  status?: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
  thumbnail?: string;
  admissionDeadline?: string;
  createdAt?: string;
}

export interface AdminCurriculumModule {
  id: string;
  title: string;
  description?: string;
  sortOrder: number;
  isPublished: boolean;
  lessons: AdminCurriculumLesson[];
}

export interface AdminCurriculumLesson {
  id: string;
  moduleId: string;
  title: string;
  content?: string;
  sortOrder: number;
  isPublished: boolean;
  materials: AdminCurriculumMaterial[];
}

export interface AdminCurriculumMaterial {
  id: string;
  lessonId: string;
  title: string;
  type: string;
  url: string;
}

export interface AdminCourseDetail {
  course: AdminCourse;
  modules: AdminCurriculumModule[];
}

interface RawRecord {
  _id?: string;
  id?: string;
  [key: string]: unknown;
}

function recordId(item: RawRecord): string {
  return String(item.id ?? item._id ?? '');
}

function normalizeCourse(item: AdminCourse & { _id?: string }): AdminCourse {
  return { ...item, id: item.id ?? item._id ?? '' };
}

export async function fetchPublishedCourses(): Promise<Course[]> {
  const courses = await fetchCourses();
  return courses.filter((course) => course.isPublished !== false && course.admissionOpen !== false && !course.demo);
}

export async function fetchPublishedCourse(id: string): Promise<Course> {
  return fetchCourse(id);
}

export async function fetchAdminCourses(token?: string | null): Promise<AdminCourse[]> {
  const data = await apiRequest<Array<AdminCourse & { _id?: string }>>('/api/courses', {
    headers: authHeaders(token),
  });
  return data.map(normalizeCourse);
}

export async function createAdminCourse(
  payload: {
    title: string;
    description: string;
    category: string;
    duration: string;
    level?: string;
    thumbnail?: string;
  },
  token?: string | null
) {
  const course = await apiRequest<AdminCourse & { _id?: string }>('/api/courses', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return normalizeCourse(course);
}

export async function updateAdminCourse(courseId: string, payload: Record<string, unknown>, token?: string | null) {
  const course = await apiRequest<AdminCourse & { _id?: string }>(`/api/courses/${courseId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return normalizeCourse(course);
}

export async function publishAdminCourse(courseId: string, token?: string | null) {
  return apiRequest(`/api/courses/${courseId}/publish`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ admissionOpen: true }),
  });
}

export async function closeAdminCourse(courseId: string, token?: string | null) {
  return apiRequest(`/api/courses/${courseId}/close`, {
    method: PATCH_METHOD,
    headers: authHeaders(token),
  });
}

const PATCH_METHOD = 'PATCH';

export async function archiveAdminCourse(courseId: string, token?: string | null) {
  return apiRequest(`/api/courses/${courseId}/archive`, {
    method: PATCH_METHOD,
    headers: authHeaders(token),
  });
}

export async function fetchAdminCourseDetail(courseId: string, token?: string | null): Promise<AdminCourseDetail> {
  const data = await apiRequest<{
    course: AdminCourse & { _id?: string };
    modules: RawRecord[];
    lessons: RawRecord[];
    materials: RawRecord[];
  }>(`/api/courses/${courseId}`, {
    headers: authHeaders(token),
  });

  const materials = (data.materials ?? []).map((item) => ({
    id: recordId(item),
    lessonId: String(item.lesson ?? ''),
    title: String(item.title ?? ''),
    type: String(item.type ?? 'LINK'),
    url: String(item.url ?? ''),
  }));

  const lessons = (data.lessons ?? []).map((item) => ({
    id: recordId(item),
    moduleId: String(item.module ?? ''),
    title: String(item.title ?? ''),
    content: String(item.content ?? ''),
    sortOrder: Number(item.sortOrder ?? 0),
    isPublished: item.isPublished !== false,
    materials: materials.filter((material) => material.lessonId === recordId(item)),
  }));

  const modules = (data.modules ?? [])
    .map((item) => ({
      id: recordId(item),
      title: String(item.title ?? ''),
      description: String(item.description ?? ''),
      sortOrder: Number(item.sortOrder ?? 0),
      isPublished: item.isPublished !== false,
      lessons: lessons
        .filter((lesson) => lesson.moduleId === recordId(item))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    course: normalizeCourse(data.course),
    modules,
  };
}

export async function createCourseModule(
  courseId: string,
  payload: { title: string; sortOrder: number },
  token?: string | null
) {
  return apiRequest(`/api/courses/${courseId}/modules`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateCourseModule(moduleId: string, payload: Record<string, unknown>, token?: string | null) {
  return apiRequest(`/api/courses/modules/${moduleId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function deleteCourseModule(moduleId: string, token?: string | null) {
  return apiRequest(`/api/courses/modules/${moduleId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export async function createCourseLesson(
  moduleId: string,
  payload: { title: string; sortOrder: number },
  token?: string | null
) {
  return apiRequest(`/api/courses/modules/${moduleId}/lessons`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateCourseLesson(lessonId: string, payload: Record<string, unknown>, token?: string | null) {
  return apiRequest(`/api/courses/lessons/${lessonId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function deleteCourseLesson(lessonId: string, token?: string | null) {
  return apiRequest(`/api/courses/lessons/${lessonId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export async function createLearningMaterial(
  lessonId: string,
  payload: { title: string; type: string; url: string },
  token?: string | null
) {
  if (!lessonId) {
    throw new Error('Select a lesson before adding material.');
  }
  return apiRequest(`/api/courses/lessons/${lessonId}/materials`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}
