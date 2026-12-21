import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import {
  createQuiz,
  fetchQuizzes,
  fetchTeacherCourseModules,
  fetchTeacherQuizResults,
  updateQuiz,
  type QuizRecord,
  type TeacherQuizResult,
} from '@/services/quizApi';
import { fetchMyTeacherCourses } from '@/services/teacherApi';
import { formatDateTime } from '@/utils/datetime';
import { liveQueryOptions } from '@/utils/liveQuery';

export function TeacherQuizzesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courseId, setCourseId] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState('5');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState('10');
  const [draft, setDraft] = useState<QuizRecord | null>(null);
  const [formError, setFormError] = useState<string>();

  const quizzesQuery = useQuery({
    queryKey: ['teacher-quizzes'],
    queryFn: () => fetchQuizzes(token),
    enabled: Boolean(token),
    ...liveQueryOptions,
  });
  const resultsQuery = useQuery({
    queryKey: ['teacher-quiz-results'],
    queryFn: () => fetchTeacherQuizResults(token),
    enabled: Boolean(token),
    ...liveQueryOptions,
  });
  const coursesQuery = useQuery({ queryKey: ['teacher-courses'], queryFn: () => fetchMyTeacherCourses(token) });
  const modulesQuery = useQuery({
    queryKey: ['teacher-course-modules', courseId],
    queryFn: () => fetchTeacherCourseModules(courseId, token),
    enabled: Boolean(courseId),
  });

  useEffect(() => {
    setModuleId('');
  }, [courseId]);

  const createMutation = useMutation({
    mutationFn: (values: { questionCount: number; timeLimitMinutes: number }) =>
      createQuiz(
        {
          courseId,
          moduleId,
          title,
          description,
          difficulty,
          questionCount: values.questionCount,
          timeLimitMinutes: values.timeLimitMinutes,
          isPublished: false,
        },
        token
      ),
    onSuccess: async (quiz) => {
      setDraft(quiz);
      setFormError(undefined);
      await queryClient.invalidateQueries({ queryKey: ['teacher-quizzes'] });
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Quiz could not be generated.'),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) => updateQuiz(id, { isPublished }, token),
    onSuccess: async () => {
      setOpen(false);
      setDraft(null);
      setTitle('');
      setDescription('');
      await queryClient.invalidateQueries({ queryKey: ['teacher-quizzes'] });
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Quiz could not be published.'),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="Quiz and Assessment"
        description="Choose a course, module, difficulty, MCQ count, and time duration. AI prepares the quiz, then students receive it after you publish."
        action={<Button onClick={() => setOpen(true)}>Add quiz</Button>}
      />
      {quizzesQuery.isLoading ? <Skeleton className="h-40" /> : null}
      {quizzesQuery.isError ? (
        <ErrorState title="Quizzes could not be loaded" description="Teacher quizzes appear after the academy server responds." onRetry={() => void quizzesQuery.refetch()} />
      ) : null}
      {quizzesQuery.data ? (
        <DataTable
          rows={quizzesQuery.data}
          rowKey={(row) => row.id}
          emptyTitle="No quizzes yet"
          emptyDescription="Add a quiz for one of your assigned courses."
          columns={[
            { key: 'title', header: 'Quiz', render: (row) => <span className="font-semibold">{row.title}</span> },
            {
              key: 'course',
              header: 'Course',
              render: (row) => (typeof row.course === 'object' ? row.course?.title : 'Course'),
            },
            {
              key: 'module',
              header: 'Module',
              render: (row) => (typeof row.module === 'object' ? row.module?.title : 'Module'),
            },
            { key: 'difficulty', header: 'Difficulty', render: (row) => row.difficulty ?? 'medium' },
            { key: 'questions', header: 'MCQs', render: (row) => row.questions.length },
            { key: 'time', header: 'Time', render: (row) => (row.timeLimitMinutes ? `${row.timeLimitMinutes} min` : '—') },
            {
              key: 'status',
              header: 'Status',
              render: (row) => (row.isPublished ? 'Published' : 'Draft — publish to send to students'),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (row) => (
                <Button
                  size="sm"
                  variant="outline"
                  loading={publishMutation.isPending}
                  onClick={() => publishMutation.mutate({ id: row.id, isPublished: !row.isPublished })}
                >
                  {row.isPublished ? 'Unpublish' : 'Publish'}
                </Button>
              ),
            },
          ]}
        />
      ) : null}

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Latest results</h2>
            <p className="mt-1 text-sm text-muted">AI-checked student scores arrive here as soon as a quiz is completed.</p>
          </div>
          <span className="rounded-full border border-lime/40 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-lime">
            Live
          </span>
        </div>
        {resultsQuery.isLoading ? <Skeleton className="h-40" /> : null}
        {resultsQuery.isError ? (
          <ErrorState title="Results unavailable" description="Student scores appear after the academy server responds." onRetry={() => void resultsQuery.refetch()} />
        ) : null}
        {resultsQuery.data ? (
          <DataTable
            rows={resultsQuery.data}
            rowKey={(row: TeacherQuizResult) => row.id}
            emptyTitle="No quiz results yet"
            emptyDescription="Scores appear here after a student completes one of your published quizzes."
            columns={[
              { key: 'student', header: 'Student', render: (row) => <span className="font-semibold">{row.studentName}</span> },
              { key: 'quiz', header: 'Quiz', render: (row) => row.quizTitle },
              { key: 'course', header: 'Course', render: (row) => row.courseTitle },
              { key: 'score', header: 'Score', className: 'whitespace-nowrap', render: (row) => `${row.score}/${row.totalPoints}` },
              { key: 'percentage', header: 'Percentage', className: 'whitespace-nowrap', render: (row) => `${row.percentage}%` },
              {
                key: 'status',
                header: 'Result',
                className: 'whitespace-nowrap',
                render: (row) => (
                  <span className={row.passed ? 'text-lime' : 'text-muted'}>{row.passed ? 'Passed' : 'Needs practice'}</span>
                ),
              },
              { key: 'submitted', header: 'Submitted', className: 'whitespace-nowrap', render: (row) => formatDateTime(row.submittedAt) },
            ]}
          />
        ) : null}
      </section>

      <Modal
        open={open}
        wide
        title="Add quiz"
        onClose={() => {
          setOpen(false);
          setDraft(null);
        }}
      >
        {draft ? (
          <div className="grid gap-4">
            <p className="text-sm text-muted">
              Saved {draft.questions.length} MCQs
              {draft.timeLimitMinutes ? ` · ${draft.timeLimitMinutes} minutes` : ''}
              {draft.difficulty ? ` · ${draft.difficulty}` : ''} for{' '}
              {typeof draft.module === 'object' ? draft.module?.title : 'the selected module'}. Review them, then publish so enrolled
              students receive this exact quiz.
            </p>
            {draft.questions.map((question, index) => (
              <div key={question.id} className="rounded-2xl border border-line p-4">
                <p className="font-semibold">
                  {index + 1}. {question.prompt}
                </p>
                <ul className="mt-2 grid gap-1 text-sm text-muted">
                  {question.options.map((option) => (
                    <li key={option}>
                      {option}
                      {question.correctAnswer === option ? ' · correct' : ''}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <FormError message={formError} />
            <Button loading={publishMutation.isPending} onClick={() => publishMutation.mutate({ id: draft.id, isPublished: true })}>
              Publish quiz
            </Button>
          </div>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const nextCount = String(form.get('questionCount') ?? questionCount);
              const nextTime = String(form.get('timeLimitMinutes') ?? timeLimitMinutes);
              setQuestionCount(nextCount);
              setTimeLimitMinutes(nextTime);
              createMutation.mutate({
                questionCount: Number.parseInt(nextCount, 10),
                timeLimitMinutes: Number.parseInt(nextTime, 10),
              });
            }}
          >
            <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
            <Textarea label="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
            <Select
              label="Course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              options={[
                { label: 'Select a course', value: '' },
                ...(coursesQuery.data ?? []).map((course) => ({
                  label: course.title,
                  value: String(course.id ?? course._id ?? ''),
                })),
              ]}
            />
            <Select
              label="Module"
              value={moduleId}
              onChange={(event) => setModuleId(event.target.value)}
              options={[
                { label: courseId ? 'Select a module' : 'Select a course first', value: '' },
                ...(modulesQuery.data ?? []).map((module) => ({
                  label: module.title,
                  value: module.id,
                })),
              ]}
            />
            <div className="grid gap-4 md:grid-cols-3">
              <Select
                label="Difficulty"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
                options={[
                  { label: 'Easy', value: 'easy' },
                  { label: 'Medium', value: 'medium' },
                  { label: 'Hard', value: 'hard' },
                ]}
              />
              <Input
                label="Number of MCQs"
                name="questionCount"
                type="number"
                min={1}
                max={20}
                value={questionCount}
                onChange={(event) => setQuestionCount(event.target.value)}
              />
              <Input
                label="Time duration (minutes)"
                name="timeLimitMinutes"
                type="number"
                min={1}
                max={180}
                value={timeLimitMinutes}
                onChange={(event) => setTimeLimitMinutes(event.target.value)}
              />
            </div>
            <FormError message={formError} />
            <Button type="submit" loading={createMutation.isPending} disabled={!courseId || !moduleId || !title.trim()}>
              Generate quiz with AI
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
