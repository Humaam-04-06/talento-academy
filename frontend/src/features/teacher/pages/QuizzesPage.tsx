import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import {
  createQuiz,
  fetchQuizzes,
  fetchTeacherCourseModules,
  fetchTeacherQuizResults,
  updateQuiz,
  type QuizRecord,
  type TeacherQuizResult,
} from '@/services/quizApi';
import { fetchMyTeacherBatches, fetchMyTeacherCourses } from '@/services/teacherApi';
import { formatDateTime } from '@/utils/datetime';
import { liveQueryOptions } from '@/utils/liveQuery';
import { compactErrors, hasErrors, validateIntegerRange, validateLength, validateRequired } from '@/utils/validation';

export function TeacherQuizzesPage() {
  const { token } = useAuth();
  const toast = useToast();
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [studentSearch, setStudentSearch] = useState('');
  const [quizCourseFilter, setQuizCourseFilter] = useState('');
  const [quizBatchFilter, setQuizBatchFilter] = useState('');
  const [resultCourseFilter, setResultCourseFilter] = useState('');
  const [resultBatchFilter, setResultBatchFilter] = useState('');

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
  const batchesQuery = useQuery({ queryKey: ['teacher-batches'], queryFn: () => fetchMyTeacherBatches(token) });
  const modulesQuery = useQuery({
    queryKey: ['teacher-course-modules', courseId],
    queryFn: () => fetchTeacherCourseModules(courseId, token),
    enabled: Boolean(courseId),
  });

  useEffect(() => {
    setModuleId('');
  }, [courseId]);

  const courseOptions = useMemo(
    () =>
      (coursesQuery.data ?? []).map((course) => ({
        label: course.title,
        value: String(course.id ?? course._id ?? ''),
      })),
    [coursesQuery.data]
  );

  const batchCourseId = (batchId: string) => {
    const batch = (batchesQuery.data ?? []).find((item) => String(item._id ?? '') === batchId);
    if (!batch) return '';
    return typeof batch.course === 'object' ? String(batch.course?._id ?? '') : String(batch.course ?? '');
  };

  const quizBatchOptions = useMemo(
    () =>
      (batchesQuery.data ?? [])
        .filter((batch) => !quizCourseFilter || batchCourseId(String(batch._id ?? '')) === quizCourseFilter)
        .map((batch) => ({ label: batch.name, value: String(batch._id ?? '') })),
    [batchesQuery.data, quizCourseFilter]
  );

  const resultBatchOptions = useMemo(
    () =>
      (batchesQuery.data ?? [])
        .filter((batch) => !resultCourseFilter || batchCourseId(String(batch._id ?? '')) === resultCourseFilter)
        .map((batch) => ({ label: batch.name, value: String(batch._id ?? '') })),
    [batchesQuery.data, resultCourseFilter]
  );

  const filteredQuizzes = useMemo(() => {
    const quizzes = quizzesQuery.data ?? [];
    const batchCourse = quizBatchFilter ? batchCourseId(quizBatchFilter) : '';
    return quizzes.filter((quiz) => {
      const courseId = typeof quiz.course === 'object' ? String(quiz.course?._id ?? '') : String(quiz.course ?? '');
      if (quizCourseFilter && courseId !== quizCourseFilter) return false;
      if (quizBatchFilter && courseId !== batchCourse) return false;
      return true;
    });
  }, [batchesQuery.data, quizBatchFilter, quizCourseFilter, quizzesQuery.data]);

  const filteredResults = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    return (resultsQuery.data ?? []).filter((result) => {
      if (resultCourseFilter && result.courseId !== resultCourseFilter) return false;
      if (resultBatchFilter && result.batchId !== resultBatchFilter) return false;
      if (query && !`${result.studentName} ${result.studentEmail}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [resultBatchFilter, resultCourseFilter, resultsQuery.data, studentSearch]);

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
      toast.success('Quiz generated', 'Review the draft, then publish it to students.');
      await queryClient.invalidateQueries({ queryKey: ['teacher-quizzes'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Quiz could not be generated.');
      setFormError(message);
      toast.error('Quiz could not be generated', message);
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) => updateQuiz(id, { isPublished }, token),
    onSuccess: async () => {
      setOpen(false);
      setDraft(null);
      setTitle('');
      setDescription('');
      toast.success('Quiz updated', 'Student access to this quiz was updated.');
      await queryClient.invalidateQueries({ queryKey: ['teacher-quizzes'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Quiz could not be published.');
      setFormError(message);
      toast.error('Quiz could not be updated', message);
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="Quiz and Assessment"
        description="Choose a course, module, difficulty, MCQ count, and time duration. AI prepares the quiz, then students receive it after you publish."
        action={<Button onClick={() => setOpen(true)}>Add quiz</Button>}
      />
      {quizzesQuery.isLoading ? <TableSkeleton /> : null}
      {quizzesQuery.isError ? (
        <ErrorState title="Quizzes could not be loaded" description="Teacher quizzes appear after the academy server responds." onRetry={() => void quizzesQuery.refetch()} />
      ) : null}
      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <Select
          label="Filter quizzes by course"
          value={quizCourseFilter}
          onChange={(event) => {
            setQuizCourseFilter(event.target.value);
            setQuizBatchFilter('');
          }}
          options={[{ label: 'All courses', value: '' }, ...courseOptions]}
        />
        <Select
          label="Filter quizzes by batch"
          value={quizBatchFilter}
          onChange={(event) => setQuizBatchFilter(event.target.value)}
          options={[{ label: 'All batches', value: '' }, ...quizBatchOptions]}
        />
      </div>
      {quizzesQuery.data ? (
        <DataTable
          rows={filteredQuizzes}
          rowKey={(row) => row.id}
          emptyTitle={quizCourseFilter || quizBatchFilter ? 'No quizzes for this filter' : 'No quizzes yet'}
          emptyDescription={
            quizCourseFilter || quizBatchFilter
              ? 'Try another course or batch, or add a quiz for this course.'
              : 'Add a quiz for one of your assigned courses.'
          }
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
        <div className="mb-4 grid gap-4 md:grid-cols-3">
          <Select
            label="Filter results by course"
            value={resultCourseFilter}
            onChange={(event) => {
              setResultCourseFilter(event.target.value);
              setResultBatchFilter('');
            }}
            options={[{ label: 'All courses', value: '' }, ...courseOptions]}
          />
          <Select
            label="Filter results by batch"
            value={resultBatchFilter}
            onChange={(event) => setResultBatchFilter(event.target.value)}
            options={[{ label: 'All batches', value: '' }, ...resultBatchOptions]}
          />
          <Input
            label="Search student"
            value={studentSearch}
            onChange={(event) => setStudentSearch(event.target.value)}
            placeholder="Search by student name or email"
          />
        </div>
        {resultsQuery.isLoading ? <TableSkeleton /> : null}
        {resultsQuery.isError ? (
          <ErrorState title="Results unavailable" description="Student scores appear after the academy server responds." onRetry={() => void resultsQuery.refetch()} />
        ) : null}
        {resultsQuery.data ? (
          <DataTable
            rows={filteredResults}
            rowKey={(row: TeacherQuizResult) => row.id}
            emptyTitle={
              studentSearch.trim() || resultCourseFilter || resultBatchFilter ? 'No matching results' : 'No quiz results yet'
            }
            emptyDescription={
              studentSearch.trim() || resultCourseFilter || resultBatchFilter
                ? 'Try another course, batch, student name, or email.'
                : 'Scores appear here after a student completes one of your published quizzes.'
            }
            columns={[
              { key: 'student', header: 'Student', render: (row) => <span className="font-semibold">{row.studentName}</span> },
              { key: 'quiz', header: 'Quiz', render: (row) => row.quizTitle },
              { key: 'course', header: 'Course', render: (row) => row.courseTitle },
              { key: 'batch', header: 'Batch', render: (row) => row.batchName || '—' },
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
              const errors = compactErrors({
                title: validateLength(title, 3, 120, 'Enter a quiz title of at least 3 characters.', 'Title cannot exceed 120 characters.'),
                description: description.trim()
                  ? validateLength(description, 10, 1000, 'Description must be at least 10 characters.', 'Description cannot exceed 1000 characters.')
                  : undefined,
                courseId: validateRequired(courseId, 'Select a course.'),
                moduleId: validateRequired(moduleId, 'Select a module.'),
                questionCount: validateIntegerRange(nextCount, 1, 20, 'number of MCQs'),
                timeLimitMinutes: validateIntegerRange(nextTime, 1, 180, 'time duration in minutes'),
              });
              setFieldErrors(errors as Record<string, string>);
              if (hasErrors(errors)) return;
              createMutation.mutate({
                questionCount: Number.parseInt(nextCount, 10),
                timeLimitMinutes: Number.parseInt(nextTime, 10),
              });
            }}
          >
            <Input label="Title" value={title} error={fieldErrors.title} onChange={(event) => setTitle(event.target.value)} />
            <Textarea label="Description" value={description} error={fieldErrors.description} onChange={(event) => setDescription(event.target.value)} />
            <Select
              label="Course"
              error={fieldErrors.courseId}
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
              error={fieldErrors.moduleId}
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
                error={fieldErrors.questionCount}
                onChange={(event) => setQuestionCount(event.target.value)}
              />
              <Input
                label="Time duration (minutes)"
                name="timeLimitMinutes"
                type="number"
                min={1}
                max={180}
                value={timeLimitMinutes}
                error={fieldErrors.timeLimitMinutes}
                onChange={(event) => setTimeLimitMinutes(event.target.value)}
              />
            </div>
            <FormError message={formError} />
            <Button type="submit" loading={createMutation.isPending}>
              Generate quiz with AI
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
