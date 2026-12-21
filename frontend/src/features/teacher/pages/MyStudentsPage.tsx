import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { fetchMyTeacherStudents } from '@/services/teacherApi';

export function TeacherStudentsPage() {
  const { token } = useAuth();
  const [courseFilter, setCourseFilter] = useState('');
  const studentsQuery = useQuery({
    queryKey: ['teacher-students'],
    queryFn: () => fetchMyTeacherStudents(token),
  });

  const courseOptions = useMemo(() => {
    const titles = new Set<string>();
    for (const student of studentsQuery.data ?? []) {
      for (const course of student.courses ?? []) {
        if (course.title) titles.add(course.title);
      }
    }
    return [...titles];
  }, [studentsQuery.data]);

  const rows = (studentsQuery.data ?? []).filter((student) => {
    if (!courseFilter) return true;
    return (student.courses ?? []).some((course) => course.title === courseFilter);
  });

  return (
    <div>
      <PageHeader eyebrow="Teacher" title="My Students" description="Students from assigned batches appear in a table and can be filtered by course name." />
      <div className="mb-6 max-w-sm">
        <Select
          label="Filter by course name"
          value={courseFilter}
          onChange={(event) => setCourseFilter(event.target.value)}
          options={[{ label: 'All courses', value: '' }, ...courseOptions.map((title) => ({ label: title, value: title }))]}
        />
      </div>
      {studentsQuery.isLoading ? <Skeleton className="h-40" /> : null}
      {studentsQuery.isError ? (
        <ErrorState
          title="Students could not be loaded"
          description="Student lists are limited to assigned batches."
          onRetry={() => {
            void studentsQuery.refetch();
          }}
        />
      ) : null}
      {studentsQuery.data ? (
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          emptyTitle="No students in assigned batches"
          emptyDescription="Enrolled students will appear here."
          columns={[
            { key: 'name', header: 'Student', render: (row) => <span className="font-semibold">{row.name}</span> },
            { key: 'email', header: 'Email', render: (row) => row.email },
            {
              key: 'courses',
              header: 'Courses',
              render: (row) => (row.courses ?? []).map((course) => course.title).join(', ') || '—',
            },
            {
              key: 'batches',
              header: 'Batches',
              render: (row) => (row.batches ?? []).map((batch) => batch.name).join(', ') || '—',
            },
          ]}
        />
      ) : null}
    </div>
  );
}
