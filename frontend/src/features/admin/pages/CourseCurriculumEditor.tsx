import { useMutation, useQuery } from '@tanstack/react-query';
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
  fetchCourseCurriculum,
  fetchPublishedCourses,
  saveCourseCurriculum,
  type CourseCurriculum,
  type CurriculumModule,
} from '@/services/courseApi';

function createId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) {
    return items;
  }
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function reindex(modules: CurriculumModule[]): CurriculumModule[] {
  return modules.map((module, moduleIndex) => ({
    ...module,
    order: moduleIndex + 1,
    topics: module.topics.map((topic, topicIndex) => ({
      ...topic,
      order: topicIndex + 1,
      lessons: topic.lessons.map((lesson, lessonIndex) => ({
        ...lesson,
        order: lessonIndex + 1,
      })),
    })),
  }));
}

export function CourseCurriculumEditor() {
  const { token } = useAuth();
  const [courseId, setCourseId] = useState('');
  const [modules, setModules] = useState<CurriculumModule[]>([]);
  const [formError, setFormError] = useState<string>();
  const [saveMessage, setSaveMessage] = useState<string>();

  const coursesQuery = useQuery({
    queryKey: ['admin-courses'],
    queryFn: fetchPublishedCourses,
  });

  const curriculumQuery = useQuery({
    queryKey: ['course-curriculum', courseId],
    queryFn: () => fetchCourseCurriculum(courseId, token),
    enabled: Boolean(courseId),
  });

  useEffect(() => {
    if (curriculumQuery.data) {
      setModules(reindex(curriculumQuery.data.modules ?? []));
    }
  }, [curriculumQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (curriculum: CourseCurriculum) => saveCourseCurriculum(courseId, curriculum, token),
    onSuccess: () => {
      setSaveMessage('Curriculum saved from the academy server.');
      setFormError(undefined);
    },
    onError: (error) => {
      setSaveMessage(undefined);
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'Curriculum could not be saved. Local edits were not treated as an official save.'
      );
    },
  });

  const updateModules = (updater: (current: CurriculumModule[]) => CurriculumModule[]) => {
    setModules((current) => reindex(updater(current)));
  };

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Admin</p>
      <h1 className="mt-3 font-display text-4xl">Course curriculum editor</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Add, edit, delete, and reorder modules, topics, and lessons. Saving succeeds only when the curriculum API accepts the update.
      </p>

      <div className="mt-8 grid gap-5">
        {coursesQuery.isLoading ? <Skeleton className="h-12" /> : null}
        {coursesQuery.isError ? (
          <ErrorState
            title="Courses could not be loaded"
            description="The curriculum editor needs the published course catalogue from the academy server."
            onRetry={() => {
              void coursesQuery.refetch();
            }}
          />
        ) : null}
        {coursesQuery.data && coursesQuery.data.length === 0 ? (
          <EmptyState title="No courses available" description="Create and publish a course before editing curriculum." />
        ) : null}
        {coursesQuery.data && coursesQuery.data.length > 0 ? (
          <Select
            label="Course"
            value={courseId}
            onChange={(event) => {
              setCourseId(event.target.value);
              setModules([]);
              setSaveMessage(undefined);
              setFormError(undefined);
            }}
            options={[
              { label: 'Select a course', value: '' },
              ...coursesQuery.data.map((course) => ({ label: course.title, value: course.id })),
            ]}
          />
        ) : null}

        {courseId && curriculumQuery.isLoading ? <Skeleton className="h-40" /> : null}
        {courseId && curriculumQuery.isError ? (
          <ErrorState
            title="Curriculum could not be loaded"
            description="You can still draft modules locally, but they will not be official until the curriculum API saves them."
            onRetry={() => {
              void curriculumQuery.refetch();
            }}
          />
        ) : null}

        {courseId ? (
          <div className="grid gap-4">
            {modules.map((module, moduleIndex) => (
              <section key={module.id} className="rounded-[28px] border border-line bg-charcoal p-5">
                <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                  <Input
                    label={`Module ${module.order}`}
                    value={module.title}
                    onChange={(event) =>
                      updateModules((current) =>
                        current.map((item) => (item.id === module.id ? { ...item, title: event.target.value } : item))
                      )
                    }
                  />
                  <div className="flex flex-wrap items-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => updateModules((current) => moveItem(current, moduleIndex, -1))}>
                      Up
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => updateModules((current) => moveItem(current, moduleIndex, 1))}>
                      Down
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateModules((current) => current.filter((item) => item.id !== module.id))}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="mt-4 grid gap-3">
                  {module.topics.map((topic, topicIndex) => (
                    <div key={topic.id} className="rounded-2xl border border-line p-4">
                      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                        <Input
                          label={`Topic ${topic.order}`}
                          value={topic.title}
                          onChange={(event) =>
                            updateModules((current) =>
                              current.map((item) =>
                                item.id === module.id
                                  ? {
                                      ...item,
                                      topics: item.topics.map((entry) =>
                                        entry.id === topic.id ? { ...entry, title: event.target.value } : entry
                                      ),
                                    }
                                  : item
                              )
                            )
                          }
                        />
                        <div className="flex flex-wrap items-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              updateModules((current) =>
                                current.map((item) =>
                                  item.id === module.id ? { ...item, topics: moveItem(item.topics, topicIndex, -1) } : item
                                )
                              )
                            }
                          >
                            Up
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              updateModules((current) =>
                                current.map((item) =>
                                  item.id === module.id ? { ...item, topics: moveItem(item.topics, topicIndex, 1) } : item
                                )
                              )
                            }
                          >
                            Down
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              updateModules((current) =>
                                current.map((item) =>
                                  item.id === module.id
                                    ? { ...item, topics: item.topics.filter((entry) => entry.id !== topic.id) }
                                    : item
                                )
                              )
                            }
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-2">
                        {topic.lessons.map((lesson, lessonIndex) => (
                          <div key={lesson.id} className="grid gap-3 md:grid-cols-[1fr_auto]">
                            <Input
                              label={`Lesson ${lesson.order}`}
                              value={lesson.title}
                              onChange={(event) =>
                                updateModules((current) =>
                                  current.map((item) =>
                                    item.id === module.id
                                      ? {
                                          ...item,
                                          topics: item.topics.map((entry) =>
                                            entry.id === topic.id
                                              ? {
                                                  ...entry,
                                                  lessons: entry.lessons.map((lessonEntry) =>
                                                    lessonEntry.id === lesson.id
                                                      ? { ...lessonEntry, title: event.target.value }
                                                      : lessonEntry
                                                  ),
                                                }
                                              : entry
                                          ),
                                        }
                                      : item
                                  )
                                )
                              }
                            />
                            <div className="flex flex-wrap items-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  updateModules((current) =>
                                    current.map((item) =>
                                      item.id === module.id
                                        ? {
                                            ...item,
                                            topics: item.topics.map((entry) =>
                                              entry.id === topic.id
                                                ? { ...entry, lessons: moveItem(entry.lessons, lessonIndex, -1) }
                                                : entry
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                              >
                                Up
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  updateModules((current) =>
                                    current.map((item) =>
                                      item.id === module.id
                                        ? {
                                            ...item,
                                            topics: item.topics.map((entry) =>
                                              entry.id === topic.id
                                                ? { ...entry, lessons: moveItem(entry.lessons, lessonIndex, 1) }
                                                : entry
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                              >
                                Down
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  updateModules((current) =>
                                    current.map((item) =>
                                      item.id === module.id
                                        ? {
                                            ...item,
                                            topics: item.topics.map((entry) =>
                                              entry.id === topic.id
                                                ? {
                                                    ...entry,
                                                    lessons: entry.lessons.filter((lessonEntry) => lessonEntry.id !== lesson.id),
                                                  }
                                                : entry
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                              >
                                Delete
                              </Button>
                            </div>
                          </div>
                        ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            updateModules((current) =>
                              current.map((item) =>
                                item.id === module.id
                                  ? {
                                      ...item,
                                      topics: item.topics.map((entry) =>
                                        entry.id === topic.id
                                          ? {
                                              ...entry,
                                              lessons: [
                                                ...entry.lessons,
                                                { id: createId('lesson'), title: 'New lesson', order: entry.lessons.length + 1 },
                                              ],
                                            }
                                          : entry
                                      ),
                                    }
                                  : item
                              )
                            )
                          }
                        >
                          Add lesson
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      updateModules((current) =>
                        current.map((item) =>
                          item.id === module.id
                            ? {
                                ...item,
                                topics: [
                                  ...item.topics,
                                  { id: createId('topic'), title: 'New topic', order: item.topics.length + 1, lessons: [] },
                                ],
                              }
                            : item
                        )
                      )
                    }
                  >
                    Add topic
                  </Button>
                </div>
              </section>
            ))}
            <Button
              variant="outline"
              onClick={() =>
                updateModules((current) => [
                  ...current,
                  { id: createId('module'), title: 'New module', order: current.length + 1, topics: [] },
                ])
              }
            >
              Add module
            </Button>
            <FormError message={formError} />
            {saveMessage ? <p className="text-sm text-mint">{saveMessage}</p> : null}
            <Button loading={saveMutation.isPending} onClick={() => saveMutation.mutate({ courseId, modules: reindex(modules) })}>
              Save curriculum
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
