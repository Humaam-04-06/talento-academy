import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import {
  createCourseLesson,
  createCourseModule,
  createLearningMaterial,
  deleteCourseLesson,
  deleteCourseModule,
  fetchAdminCourseDetail,
  fetchAdminCourses,
  updateCourseLesson,
  updateCourseModule,
} from '@/services/courseApi';

export function CourseCurriculumEditor() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [courseId, setCourseId] = useState('');
  const [moduleTitle, setModuleTitle] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [formError, setFormError] = useState<string>();

  const coursesQuery = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => fetchAdminCourses(token),
  });

  const curriculumQuery = useQuery({
    queryKey: ['admin-curriculum', courseId],
    queryFn: () => fetchAdminCourseDetail(courseId, token),
    enabled: Boolean(courseId),
  });

  const lessons = curriculumQuery.data?.modules.flatMap((module) => module.lessons) ?? [];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-curriculum', courseId] });
  };

  useEffect(() => {
    if (lessons.length === 0) {
      if (selectedLessonId) setSelectedLessonId('');
      return;
    }
    if (!lessons.some((lesson) => lesson.id === selectedLessonId)) {
      setSelectedLessonId(lessons[0].id);
    }
  }, [curriculumQuery.data, selectedLessonId]);

  const run = async (action: () => Promise<unknown>) => {
    try {
      setFormError(undefined);
      await action();
      await refresh();
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Curriculum update failed.'
      );
    }
  };

  const normalizeMaterialUrl = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const addModule = useMutation({
    mutationFn: () =>
      createCourseModule(
        courseId,
        { title: moduleTitle || 'New module', sortOrder: curriculumQuery.data?.modules.length ?? 0 },
        token
      ),
    onSuccess: async () => {
      setModuleTitle('');
      await refresh();
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Module could not be created.'),
  });

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Admin</p>
      <h1 className="mt-3 font-display text-4xl">Course curriculum editor</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Add, edit, delete, and reorder modules and lessons using the live curriculum APIs. Changes save only when the academy server accepts them.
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
            <div className="flex flex-wrap gap-3">
              <Input label="New module title" value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} />
              <Button className="self-end" loading={addModule.isPending} onClick={() => addModule.mutate()}>
                Add module
              </Button>
            </div>
            {curriculumQuery.data.modules.map((module, index) => (
              <section key={module.id} className="rounded-[28px] border border-line bg-charcoal p-5">
                <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                  <Input
                    label={`Module ${index + 1}`}
                    defaultValue={module.title}
                    onBlur={(event) => {
                      if (event.target.value !== module.title) {
                        void run(() => updateCourseModule(module.id, { title: event.target.value }, token));
                      }
                    }}
                  />
                  <div className="flex flex-wrap items-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void run(() => updateCourseModule(module.id, { sortOrder: Math.max(0, module.sortOrder - 1) }, token))}
                    >
                      Up
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void run(() => updateCourseModule(module.id, { sortOrder: module.sortOrder + 1 }, token))}
                    >
                      Down
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => void run(() => deleteCourseModule(module.id, token))}>
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="mt-4 grid gap-3">
                  {module.lessons.map((lesson, lessonIndex) => (
                    <div key={lesson.id} className="rounded-2xl border border-line p-4">
                      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                        <Input
                          label={`Lesson ${lessonIndex + 1}`}
                          defaultValue={lesson.title}
                          onBlur={(event) => {
                            if (event.target.value !== lesson.title) {
                              void run(() => updateCourseLesson(lesson.id, { title: event.target.value }, token));
                            }
                          }}
                        />
                        <div className="flex flex-wrap items-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void run(() => updateCourseLesson(lesson.id, { sortOrder: Math.max(0, lesson.sortOrder - 1) }, token))
                            }
                          >
                            Up
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void run(() => updateCourseLesson(lesson.id, { sortOrder: lesson.sortOrder + 1 }, token))}
                          >
                            Down
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => void run(() => deleteCourseLesson(lesson.id, token))}>
                            Delete
                          </Button>
                        </div>
                      </div>
                      {lesson.materials.length > 0 ? (
                        <ul className="mt-3 grid gap-1 text-sm text-muted">
                          {lesson.materials.map((material) => (
                            <li key={material.id}>
                              {material.title} · {material.url}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-3">
                    <Input
                      label="New lesson title"
                      value={selectedModuleId === module.id ? lessonTitle : ''}
                      onChange={(event) => {
                        setSelectedModuleId(module.id);
                        setLessonTitle(event.target.value);
                      }}
                    />
                    <Button
                      className="self-end"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        void run(async () => {
                          await createCourseLesson(module.id, { title: lessonTitle || 'New lesson', sortOrder: module.lessons.length }, token);
                          setLessonTitle('');
                        })
                      }
                    >
                      Add lesson
                    </Button>
                  </div>
                </div>
              </section>
            ))}
            <div className="grid gap-3 rounded-[28px] border border-line bg-olive p-5 md:grid-cols-3">
              <Select
                label="Lesson for material"
                value={selectedLessonId}
                onChange={(event) => setSelectedLessonId(event.target.value)}
                options={[
                  { label: lessons.length === 0 ? 'Add a lesson first' : 'Select a lesson', value: '' },
                  ...lessons.map((lesson) => ({ label: lesson.title, value: lesson.id })),
                ]}
              />
              <Input label="Material title" value={materialTitle} onChange={(event) => setMaterialTitle(event.target.value)} />
              <Input
                label="Material URL"
                value={materialUrl}
                onChange={(event) => setMaterialUrl(event.target.value)}
                placeholder="https://example.com/notes"
              />
              <Button
                disabled={lessons.length === 0}
                onClick={() =>
                  void run(async () => {
                    if (lessons.length === 0) {
                      throw new Error('Add a lesson before attaching material.');
                    }
                    if (!selectedLessonId) {
                      throw new Error('Select a lesson before adding material.');
                    }
                    if (!materialTitle.trim()) {
                      throw new Error('Enter a material title.');
                    }
                    const url = normalizeMaterialUrl(materialUrl);
                    if (!url) {
                      throw new Error('Enter a material URL.');
                    }
                    await createLearningMaterial(
                      selectedLessonId,
                      { title: materialTitle.trim(), type: 'LINK', url },
                      token
                    );
                    setMaterialTitle('');
                    setMaterialUrl('');
                  })
                }
              >
                Add material
              </Button>
              {lessons.length === 0 ? (
                <p className="text-sm text-muted md:col-span-3">
                  Materials attach to a lesson. Add a module, then add a lesson, then save the material.
                </p>
              ) : null}
            </div>
            <FormError message={formError} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
