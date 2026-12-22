import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { PasswordField } from '@/components/ui/PasswordField';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import { acceptTeacherInvite, previewTeacherInvite } from '@/services/teacherApi';
import { PasswordChecklist } from '@/features/authentication/PasswordChecklist';
import {
  compactErrors,
  hasErrors,
  PASSWORD_HINT,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
} from '@/utils/validation';

export function TeacherAcceptInvitePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { establishSession } = useAuth();
  const token = params.get('token') ?? '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const inviteQuery = useQuery({
    queryKey: ['teacher-invite', token],
    queryFn: () => previewTeacherInvite(token),
    enabled: token.length >= 16,
    retry: false,
  });

  useEffect(() => {
    if (inviteQuery.data) {
      setName(inviteQuery.data.name);
      setEmail(inviteQuery.data.email);
    }
  }, [inviteQuery.data]);

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Teacher account</p>
      <h2 className="mt-3 font-display text-[2rem] leading-tight">Activate your teaching account</h2>
      <p className="mt-3 text-muted">Confirm your details, set a password, and join the teacher dashboard.</p>
      {!token ? <p className="mt-6 text-sm text-red-300">This invitation link is missing or incomplete.</p> : null}
      {inviteQuery.isError ? (
        <p className="mt-6 text-sm text-red-300">
          {inviteQuery.error instanceof ApiError ? inviteQuery.error.message : 'This invitation link is invalid or expired.'}
        </p>
      ) : null}
      <form
        className="mt-8 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const errors = compactErrors({
            name: validateName(name),
            email: validateEmail(email),
            password: validatePassword(password),
            confirmPassword: validateConfirmPassword(password, confirmPassword),
          });
          setFieldErrors(errors as Record<string, string>);
          if (hasErrors(errors)) return;
          setLoading(true);
          setFormError(undefined);
          void acceptTeacherInvite({ token, name, email, password })
            .then((result) => {
              establishSession(result.user, result.token, true);
              navigate('/teacher/dashboard');
            })
            .catch((error: unknown) => {
              setFormError(error instanceof ApiError ? error.message : 'Invitation could not be accepted.');
            })
            .finally(() => setLoading(false));
        }}
      >
        <Input label="Full name" value={name} error={fieldErrors.name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
        <Input label="Email address" type="email" value={email} error={fieldErrors.email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
        <PasswordField label="Password" value={password} error={fieldErrors.password} hint={PASSWORD_HINT} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
        <PasswordChecklist password={password} />
        <PasswordField
          label="Confirm password"
          value={confirmPassword}
          error={fieldErrors.confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
        />
        <FormError message={formError} />
        <Button
          type="submit"
          loading={loading || inviteQuery.isLoading}
          disabled={!token || inviteQuery.isError}
        >
          Activate account
        </Button>
        <Link to="/login" className="text-sm text-lime">
          Back to login
        </Link>
      </form>
    </div>
  );
}
