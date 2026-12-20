import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { PasswordField } from '@/components/ui/PasswordField';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean(),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await login({ email: values.email, password: values.password }, values.remember);
      navigate('/dashboard');
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Unable to sign in right now.');
    }
  });

  return (
    <form className="grid gap-5" onSubmit={onSubmit} noValidate>
      <Input label="Email address" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <div className="flex items-center justify-between gap-4">
        <Checkbox label="Remember me" {...register('remember')} />
        <Link to="/forgot-password" className="text-sm text-lime hover:text-mint">
          Forgot password
        </Link>
      </div>
      <FormError message={formError} />
      <Button type="submit" size="lg" loading={isSubmitting}>
        Login
      </Button>
      <p className="text-sm text-muted">
        New to Talento Academy?{' '}
        <Link to="/register" className="font-semibold text-lime hover:text-mint">
          Register
        </Link>
      </p>
    </form>
  );
}
