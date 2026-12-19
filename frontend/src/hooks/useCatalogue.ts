import { useQuery } from '@tanstack/react-query';
import { demoCourses, demoMentors, demoWorkshops } from '@/data/demoContent';
import { fetchCourse, fetchCourses, fetchMentors, fetchWorkshops } from '@/services/catalogueApi';
import type { Course } from '@/types/catalogue';

export function useCourses() {
  return useQuery({
    queryKey: ['courses'],
    queryFn: fetchCourses,
  });
}

export function useCourse(id?: string) {
  return useQuery({
    queryKey: ['course', id],
    queryFn: () => fetchCourse(id ?? ''),
    enabled: Boolean(id) && !id?.startsWith('demo-'),
  });
}

export function useWorkshops() {
  return useQuery({
    queryKey: ['workshops'],
    queryFn: fetchWorkshops,
  });
}

export function useMentors() {
  return useQuery({
    queryKey: ['mentors'],
    queryFn: fetchMentors,
  });
}

export function getDemoCourse(id?: string): Course | undefined {
  return demoCourses.find((course) => course.id === id);
}

export { demoCourses, demoMentors, demoWorkshops };
