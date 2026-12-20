import { apiRequest, authHeaders } from '@/services/api';
import { fetchCourse, fetchCourses } from '@/services/catalogueApi';
import type { Course } from '@/types/catalogue';

export interface CurriculumLesson {
  id: string;
  title: string;
  order: number;
}

export interface CurriculumTopic {
  id: string;
  title: string;
  order: number;
  lessons: CurriculumLesson[];
}

export interface CurriculumModule {
  id: string;
  title: string;
  order: number;
  topics: CurriculumTopic[];
}

export interface CourseCurriculum {
  courseId: string;
  modules: CurriculumModule[];
}

export async function fetchPublishedCourses(): Promise<Course[]> {
  const courses = await fetchCourses();
  return courses.filter((course) => course.isPublished !== false && course.admissionOpen !== false && !course.demo);
}

export async function fetchPublishedCourse(id: string): Promise<Course> {
  return fetchCourse(id);
}

export async function fetchCourseCurriculum(courseId: string, token?: string | null): Promise<CourseCurriculum> {
  return apiRequest<CourseCurriculum>(`/api/courses/${courseId}/curriculum`, {
    headers: authHeaders(token),
  });
}

export async function saveCourseCurriculum(
  courseId: string,
  curriculum: CourseCurriculum,
  token?: string | null
): Promise<CourseCurriculum> {
  return apiRequest<CourseCurriculum>(`/api/courses/${courseId}/curriculum`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(curriculum),
  });
}
