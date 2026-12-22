import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { validateLength } from '@/utils/validation';
import {
  createCourseModule,
  deleteCourseModule,
  fetchAdminCourseDetail,
  fetchAdminCourses,
  updateCourseModule,
} from '@/services/courseApi';

export function CourseCurriculumEditor() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [courseId, setCourseId] = useState('');
  const [moduleTitle, setModuleTitle] = useState('');
  const [formError, setFormError] = useState<string>();
  const [moduleErrors, setModuleErrors] = useState<Record<string, string>>({});

  const coursesQuery = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => fetchAdminCourses(token),
  });

  const curriculumQuery = useQuery({
    queryKey: ['admin-curriculum', courseId],
    queryFn: () => fetchAdminCourseDetail(courseId, token),
    enabled: Boolean(courseId),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-curriculum', courseId] });
    await queryClient.invalidateQueries({ queryKey: ['public-course'] });
  };

  const addModule = useMutation({
    mutationFn: () => {
      const title = moduleTitle.trim();
      const titleError = validateLength(title, 2, 120, 'Enter a module name of at least 2 characters.', 'Module name cannot exceed 120 characters.');
      if (titleError) {
        throw new Error(titleError);
      }
      return createCourseModule(courseId, { title, sortOrder: (curriculumQuery.data?.modules.length ?? 0) + 1 }, token);
    },
    onSuccess: async () => {
      setModuleTitle('');
      setFormError(undefined);
      toast.success('Module added', 'The module was numbered and saved to this course.');
      await refresh();
    },
    onError: (error) => {
      const message = errorMessage(error, 'Module could not be created.');
      setFormError(message);
      toast.error('Module could not be added', message);
    },
  });

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Admin</p>
      <h1 className="mt-3 font-display text-4xl">Course curriculum editor</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Select a course, enter a module name, and add it. Modules are numbered in the order they are added.
      </p>

      <div className="mt-8 grid gap-5">
        {coursesQuery.isLoading ? <Skeleton className="h-12" /> : null}
        {coursesQuery.isError ? (
          <ErrorState
            title="Courses could not be loaded"
            description="The curriculum editor needs the admin course list."
            onRetry={() => {
              void coursesQuery.refetch();
            }}
          />
        ) : null}
        {coursesQuery.data && coursesQuery.data.length === 0 ? (
          <EmptyState title="No courses available" description="Create a course before editing curriculum." />
        ) : null}
        {coursesQuery.data && coursesQuery.data.length > 0 ? (
          <Select
            label="Course"
            value={courseId}
            onChange={(event) => {
              setCourseId(event.target.value);
              setFormError(undefined);
            }}
            options={[
              { label: 'Select a course', value: '' },
              ...coursesQuery.data.map((course) => ({
                label: `${course.title} (${course.status ?? 'DRAFT'})`,
                value: course.id,
              })),
            ]}
          />
        ) : null}

        {courseId && curriculumQuery.isLoading ? <Skeleton className="h-40" /> : null}
        {courseId && curriculumQuery.isError ? (
          <ErrorState
            title="Curriculum could not be loaded"
            description="The admin course curriculum API did not return this course."
            onRetry={() => {
              void curriculumQuery.refetch();
            }}
          />
        ) : null}

        {courseId && curriculumQuery.data ? (
          <div className="grid gap-4">
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                addModule.mutate();
              }}
            >
              <Input
                label="Module name"
                value={moduleTitle}
                error={formError}
                onChange={(event) => {
                  setModuleTitle(event.target.value);
                  setFormError(undefined);
                }}
                placeholder="Enter module name"
              />
              <Button className="self-end" type="submit" loading={addModule.isPending}>
                Add module
              </Button>
            </form>
            {curriculumQuery.data.modules.length === 0 ? (
              <EmptyState title="No modules yet" description="Add the first module name for this course." />
            ) : null}
            {curriculumQuery.data.modules.map((module, index) => (
              <section key={module.id} className="rounded-[28px] border border-line bg-charcoal p-5">
                <div className="grid gap-3 md:grid-cols-[auto_1fr_auto] md:items-end">
                  <p className="grid h-12 place-items-center rounded-2xl border border-line bg-olive px-4 text-sm font-semibold text-lime">
                    Module {index + 1}
                  </p>
                  <Input
                    label={`Module ${index + 1} name`}
                    defaultValue={module.title}
                    error={moduleErrors[module.id]}
                    onBlur={(event) => {
                      const nextTitle = event.target.value.trim();
                      const titleError = validateLength(
                        nextTitle,
                        2,
                        120,
                        'Enter a module name of at least 2 characters.',
                        'Module name cannot exceed 120 characters.'
                      );
                      if (titleError) {
                        setModuleErrors((current) => ({ ...current, [module.id]: titleError }));
                        return;
                      }
                      setModuleErrors((current) => ({ ...current, [module.id]: '' }));
                      if (nextTitle !== module.title) {
                        void updateCourseModule(module.id, { title: nextTitle }, token)
                          .then(() => {
                            toast.success('Module updated', 'The module name was saved.');
                            return refresh();
                          })
                          .catch((error: unknown) => {
                            const message = errorMessage(error, 'Module could not be updated.');
                            setFormError(message);
                            toast.error('Module could not be updated', message);
                          });
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      void deleteCourseModule(module.id, token)
                        .then(() => {
                          toast.success('Module deleted', 'Remaining modules were renumbered.');
                          return refresh();
                        })
                        .catch((error: unknown) => {
                          const message = errorMessage(error, 'Module could not be deleted.');
                          setFormError(message);
                          toast.error('Module could not be deleted', message);
                        });
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </section>
            ))}
            <FormError message={formError} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
