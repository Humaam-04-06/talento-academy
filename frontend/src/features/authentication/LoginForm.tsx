import { zodResolver } from '@hookform/resolvers/zod';
import { LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { PasswordField } from '@/components/ui/PasswordField';
import { TinctureButton } from '@/components/ui/TinctureButton';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import { cn } from '@/utils/cn';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean(),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string>();
  const [shake, setShake] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '', remember: true },
  });

  const onSubmit = handleSubmit(
    async (values) => {
      setFormError(undefined);
      try {
        await login({ email: values.email, password: values.password }, values.remember);
        navigate('/dashboard');
      } catch (error) {
        setFormError(error instanceof ApiError ? error.message : 'Unable to sign in right now.');
        setShake(true);
        window.setTimeout(() => setShake(false), 400);
      }
    },
    () => {
      setShake(true);
      window.setTimeout(() => setShake(false), 400);
    }
  );

  return (
    <form className={cn('grid gap-5', shake && 'login-shake')} onSubmit={onSubmit} noValidate>
      <Input
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="Academy email"
        icon={<Mail className="h-4 w-4" aria-hidden="true" />}
        error={errors.email?.message}
        {...register('email')}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        placeholder="Your password"
        icon={<LockKeyhole className="h-4 w-4" aria-hidden="true" />}
        error={errors.password?.message}
        {...register('password')}
      />
      <div className="flex items-center justify-between gap-3">
        <Checkbox label="Remember me" labelClassName="whitespace-nowrap" {...register('remember')} />
        <Link to="/forgot-password" className="shrink-0 whitespace-nowrap text-sm text-lime transition hover:text-mint">
          Forgot password
        </Link>
      </div>
      <FormError message={formError} />
      <div className="flex justify-center">
        <TinctureButton
          type="submit"
          label={isSubmitting ? 'Signing in...' : 'Sign in'}
          loading={isSubmitting}
          size="lg"
          width={1080}
          className="w-[260px]"
        />
      </div>
      <p className="text-center text-sm text-muted">
        New to Talento Academy?{' '}
        <Link to="/register" className="font-semibold text-lime hover:text-mint">
          Start admission
        </Link>
      </p>
    </form>
  );
}
