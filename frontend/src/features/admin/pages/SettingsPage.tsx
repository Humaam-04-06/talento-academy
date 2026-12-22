import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { validateLength } from '@/utils/validation';
import { fetchAcademySettings, updateAcademySettings } from '@/services/settingsApi';

export function AdminSettingsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [faqChatPrompt, setFaqChatPrompt] = useState('');
  const [courseAdvisorPrompt, setCourseAdvisorPrompt] = useState('');
  const [faqMessage, setFaqMessage] = useState<string>();
  const [advisorMessage, setAdvisorMessage] = useState<string>();
  const [faqError, setFaqError] = useState<string>();
  const [advisorError, setAdvisorError] = useState<string>();

  const settingsQuery = useQuery({
    queryKey: ['academy-settings'],
    queryFn: () => fetchAcademySettings(token),
  });

  useEffect(() => {
    if (!settingsQuery.data) return;
    setFaqChatPrompt(settingsQuery.data.faqChatPrompt ?? '');
    setCourseAdvisorPrompt(settingsQuery.data.courseAdvisorPrompt ?? '');
  }, [settingsQuery.data]);

  const faqMutation = useMutation({
    mutationFn: () => updateAcademySettings({ faqChatPrompt }, token),
    onSuccess: async (data) => {
      setFaqChatPrompt(data.faqChatPrompt ?? faqChatPrompt);
      setFaqError(undefined);
      setFaqMessage('FAQ chatbot prompt saved. The chatbot will use this prompt.');
      toast.success('FAQ prompt saved', 'The FAQ chatbot will follow this prompt.');
      await queryClient.invalidateQueries({ queryKey: ['academy-settings'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'FAQ prompt could not be saved.');
      setFaqError(message);
      toast.error('FAQ prompt could not be saved', message);
    },
  });

  const advisorMutation = useMutation({
    mutationFn: () => updateAcademySettings({ courseAdvisorPrompt }, token),
    onSuccess: async (data) => {
      setCourseAdvisorPrompt(data.courseAdvisorPrompt ?? courseAdvisorPrompt);
      setAdvisorError(undefined);
      setAdvisorMessage('Course Advisor prompt saved. The advisor will use this prompt.');
      toast.success('Course Advisor prompt saved', 'The Course Advisor will follow this prompt.');
      await queryClient.invalidateQueries({ queryKey: ['academy-settings'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Course Advisor prompt could not be saved.');
      setAdvisorError(message);
      toast.error('Course Advisor prompt could not be saved', message);
    },
  });

  if (settingsQuery.isLoading) return <Skeleton className="h-40" />;
  if (settingsQuery.isError) {
    return (
      <ErrorState
        title="Settings unavailable"
        description="Academy chatbot settings could not be loaded."
        onRetry={() => {
          void settingsQuery.refetch();
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Academy Settings"
        description="Set the FAQ chatbot and Course Advisor prompts. After you click Done, each assistant follows the saved prompt."
      />
      <div className="grid gap-6">
        <form
          className="grid gap-4 rounded-[28px] border border-line bg-charcoal p-6"
          onSubmit={(event) => {
            event.preventDefault();
            setFaqMessage(undefined);
            const error = faqChatPrompt.trim()
              ? validateLength(faqChatPrompt, 10, 4000, 'Enter a prompt of at least 10 characters.', 'Prompt cannot exceed 4000 characters.')
              : undefined;
            if (error) {
              setFaqError(error);
              return;
            }
            faqMutation.mutate();
          }}
        >
          <Textarea
            label="FAQ chatbot prompt"
            value={faqChatPrompt}
            onChange={(event) => setFaqChatPrompt(event.target.value)}
            error={faqError}
            placeholder="Example: Answer in a friendly academy tone and always mention the next admission step."
          />
          <FormError message={faqError} />
          {faqMessage ? <p className="text-sm text-mint">{faqMessage}</p> : null}
          <Button type="submit" loading={faqMutation.isPending}>
            Done
          </Button>
        </form>
        <form
          className="grid gap-4 rounded-[28px] border border-line bg-charcoal p-6"
          onSubmit={(event) => {
            event.preventDefault();
            setAdvisorMessage(undefined);
            const error = courseAdvisorPrompt.trim()
              ? validateLength(
                  courseAdvisorPrompt,
                  10,
                  4000,
                  'Enter a prompt of at least 10 characters.',
                  'Prompt cannot exceed 4000 characters.'
                )
              : undefined;
            if (error) {
              setAdvisorError(error);
              return;
            }
            advisorMutation.mutate();
          }}
        >
          <Textarea
            label="Course Advisor prompt"
            value={courseAdvisorPrompt}
            error={advisorError}
            onChange={(event) => setCourseAdvisorPrompt(event.target.value)}
            placeholder="Example: Recommend only published courses that are open for admission."
          />
          <FormError message={advisorError} />
          {advisorMessage ? <p className="text-sm text-mint">{advisorMessage}</p> : null}
          <Button type="submit" loading={advisorMutation.isPending}>
            Done
          </Button>
        </form>
      </div>
    </div>
  );
}
