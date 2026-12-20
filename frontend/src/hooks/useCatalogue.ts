import { useQuery } from '@tanstack/react-query';
import { fetchCourse, fetchCourses, fetchMentors, fetchWorkshops } from '@/services/catalogueApi';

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
    enabled: Boolean(id),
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
