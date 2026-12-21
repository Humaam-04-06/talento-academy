import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
import { createQuiz, fetchQuizzes, updateQuiz } from '@/services/quizApi';
import { fetchMyTeacherCourses } from '@/services/teacherApi';

interface DraftQuestion {
  prompt: string;
  optionsText: string;
  correctAnswer: string;
}

const emptyQuestion = (): DraftQuestion => ({ prompt: '', optionsText: '', correctAnswer: '' });

export function TeacherQuizzesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courseId, setCourseId] = useState('');
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyQuestion()]);
  const [formError, setFormError] = useState<string>();

  const quizzesQuery = useQuery({ queryKey: ['teacher-quizzes'], queryFn: () => fetchQuizzes(token) });
  const coursesQuery = useQuery({ queryKey: ['teacher-courses'], queryFn: () => fetchMyTeacherCourses(token) });

  const createMutation = useMutation({
    mutationFn: () =>
      createQuiz(
        {
          courseId,
          title,
          description,
          isPublished: true,
          questions: questions.map((question) => ({
            prompt: question.prompt,
            options: question.optionsText.split('\n').map((item) => item.trim()).filter(Boolean),
            correctAnswer: question.correctAnswer,
          })),
        },
        token
      ),
    onSuccess: async () => {
      setOpen(false);
      setTitle('');
      setDescription('');
      setQuestions([emptyQuestion()]);
      setFormError(undefined);
      await queryClient.invalidateQueries({ queryKey: ['teacher-quizzes'] });
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Quiz could not be saved.'),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) => updateQuiz(id, { isPublished }, token),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['teacher-quizzes'] });
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="Quiz and Assessment"
        description="Add quizzes for your assigned courses. Published quizzes appear on the student dashboard."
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
            { key: 'questions', header: 'Questions', render: (row) => row.questions.length },
            { key: 'status', header: 'Status', render: (row) => (row.isPublished ? 'Published' : 'Draft') },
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

      <Modal open={open} title="Add quiz" onClose={() => setOpen(false)}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate();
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
          {questions.map((question, index) => (
            <div key={index} className="grid gap-3 rounded-2xl border border-line p-4">
              <Input
                label={`Question ${index + 1}`}
                value={question.prompt}
                onChange={(event) =>
                  setQuestions((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, prompt: event.target.value } : item)))
                }
              />
              <Textarea
                label="Options, one per line"
                value={question.optionsText}
                onChange={(event) =>
                  setQuestions((current) =>
                    current.map((item, itemIndex) => (itemIndex === index ? { ...item, optionsText: event.target.value } : item))
                  )
                }
              />
              <Input
                label="Correct answer"
                value={question.correctAnswer}
                onChange={(event) =>
                  setQuestions((current) =>
                    current.map((item, itemIndex) => (itemIndex === index ? { ...item, correctAnswer: event.target.value } : item))
                  )
                }
              />
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => setQuestions((current) => [...current, emptyQuestion()])}>
            Add another question
          </Button>
          <FormError message={formError} />
          <Button type="submit" loading={createMutation.isPending} disabled={!courseId}>
            Save and publish quiz
          </Button>
        </form>
      </Modal>
    </div>
  );
}
