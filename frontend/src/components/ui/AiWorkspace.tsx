import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { FormError } from '@/components/ui/FormError';
import { PageHero } from '@/components/ui/PageHero';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError, apiRequest, authHeaders } from '@/services/api';

interface AiWorkspaceProps {
  eyebrow: string;
  title: string;
  description: string;
  endpoint: string;
  promptLabel: string;
  placeholder: string;
  requiresAuth?: boolean;
  minLength?: number;
}

export function AiWorkspace({
  eyebrow,
  title,
  description,
  endpoint,
  promptLabel,
  placeholder,
  requiresAuth = false,
  minLength = 8,
}: AiWorkspaceProps) {
  const { token, isAuthenticated } = useAuth();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [reply, setReply] = useState<string>();

  const onSubmit = async () => {
    if (requiresAuth && !isAuthenticated) {
      setError('Sign in to use this AI feature.');
      return;
    }

    if (message.trim().length < minLength) {
      setError('Enter a more specific question or goal.');
      return;
    }

    setLoading(true);
    setError(undefined);
    setReply(undefined);

    try {
      const data = await apiRequest<Record<string, unknown>>(endpoint, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ message }),
      });
      const nextReply =
        (typeof data.reply === 'string' && data.reply) ||
        (typeof data.answer === 'string' && data.answer) ||
        (typeof data.message === 'string' && data.message) ||
        JSON.stringify(data, null, 2);
      setReply(nextReply);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'This AI feature is not available from the academy server yet.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHero eyebrow={eyebrow} title={title} description={description} />
      <Container className="grid gap-6 py-12 lg:grid-cols-[0.9fr_1.1fr] md:py-16">
        <form
          className="rounded-[28px] border border-line bg-charcoal p-6"
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmit();
          }}
        >
          {requiresAuth && !isAuthenticated ? (
            <p className="mb-4 text-sm text-muted">
              Public pages can explain this feature. Personalized use requires login.{' '}
              <Link to="/login" className="text-lime">
                Login
              </Link>
            </p>
          ) : null}
          <Textarea
            label={promptLabel}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={placeholder}
          />
          <div className="mt-5">
            <FormError message={error} />
          </div>
          <Button className="mt-5" type="submit" loading={loading}>
            Send request
          </Button>
        </form>
        <div className="rounded-[28px] border border-line bg-olive p-6">
          <h2 className="font-display text-2xl">Response</h2>
          {reply ? (
            <pre className="mt-4 whitespace-pre-wrap text-sm text-warm">{reply}</pre>
          ) : (
            <p className="mt-4 text-muted">
              Responses appear here only when the academy AI service returns a real result. If the
              service is unavailable, the form will show that status instead of a simulated answer.
            </p>
          )}
        </div>
      </Container>
    </div>
  );
}
