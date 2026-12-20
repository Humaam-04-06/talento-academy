import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import type { AdmissionFormValues } from '@/features/admissions/types';
import type { Course } from '@/types/catalogue';

interface CourseSelectionStepProps {
  values: AdmissionFormValues;
  errors: Record<string, string>;
  courses: Course[];
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  onChange: (patch: Partial<AdmissionFormValues>) => void;
}

export function CourseSelectionStep({
  values,
  errors,
  courses,
  loading,
  loadError,
  onRetry,
  onChange,
}: CourseSelectionStepProps) {
  const selected = courses.find((course) => course.id === values.courseId);

  if (loading) {
    return <Skeleton className="h-48" />;
  }

  if (loadError) {
    return (
      <ErrorState
        title="Open courses could not be loaded"
        description="Admission can list only published courses that are currently open. Demo catalogue items are not used here."
        onRetry={onRetry}
      />
    );
  }

  if (courses.length === 0) {
    return (
      <EmptyState
        title="No courses are open for admission"
        description="Draft, closed, archived, or unpublished courses are not shown in this form."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <Select
        label="Course"
        value={values.courseId}
        error={errors.courseId}
        onChange={(event) => onChange({ courseId: event.target.value })}
        options={[{ label: 'Select a course', value: '' }, ...courses.map((course) => ({ label: course.title, value: course.id }))]}
      />
      {selected ? (
        <div className="rounded-[24px] border border-line bg-olive/50 p-5">
          <p className="font-display text-2xl">{selected.title}</p>
          <p className="mt-2 text-sm capitalize text-mint">
            {selected.level} · {selected.duration}
          </p>
          <p className="mt-3 text-sm text-muted">{selected.description}</p>
        </div>
      ) : null}
      <Textarea
        label="Learning goals / reason for joining"
        value={values.learningGoals}
        error={errors.learningGoals}
        onChange={(event) => onChange({ learningGoals: event.target.value })}
      />
      <Select
        label="Preferred learning mode"
        value={values.preferredMode}
        onChange={(event) => onChange({ preferredMode: event.target.value })}
        options={[
          { label: 'No preference yet', value: '' },
          { label: 'Online', value: 'online' },
          { label: 'In person', value: 'in-person' },
          { label: 'Hybrid', value: 'hybrid' },
        ]}
      />
    </div>
  );
}
