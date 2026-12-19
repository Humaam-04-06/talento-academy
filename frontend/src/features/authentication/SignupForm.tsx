import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { PasswordField } from '@/components/ui/PasswordField';
import { useAuth } from '@/features/authentication/AuthProvider';
import { getPasswordStrength } from '@/features/authentication/passwordStrength';
import { ApiError } from '@/services/api';

const signupSchema = z
  .object({
    name: z.string().min(2, 'Enter your full name').max(100, 'Name cannot exceed 100 characters'),
    email: z.string().email('Enter a valid email'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Z]/, 'Add an uppercase letter')
      .regex(/[a-z]/, 'Add a lowercase letter')
      .regex(/\d/, 'Add a number'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    terms: z.boolean().refine((value) => value, 'Accept the terms to continue'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type SignupValues = z.infer<typeof signupSchema>;

export function SignupForm() {
  const { register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      terms: false,
    },
  });

  const password = watch('password');
  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await createAccount({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      navigate('/register');
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Unable to create an account right now.');
    }
  });

  return (
    <form className="grid gap-5" onSubmit={onSubmit} noValidate>
      <Input label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
      <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <div>
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-muted">Password strength</span>
          <span className="text-warm">{password ? strength.label : 'Not set'}</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              className={`h-1.5 rounded-full ${strength.score >= step ? 'bg-lime' : 'bg-line'}`}
            />
          ))}
        </div>
        <ul className="mt-3 grid gap-1 text-xs text-muted">
          <li>{strength.checks.length ? '✓' : '•'} At least 8 characters</li>
          <li>{strength.checks.upper ? '✓' : '•'} One uppercase letter</li>
          <li>{strength.checks.lower ? '✓' : '•'} One lowercase letter</li>
          <li>{strength.checks.number ? '✓' : '•'} One number</li>
        </ul>
      </div>
      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <Checkbox
        label="I agree to share these account details with Talento Academy."
        error={errors.terms?.message}
        {...register('terms')}
      />
      <FormError message={formError} />
      <Button type="submit" size="lg" loading={isSubmitting}>
        Create account
      </Button>
      <p className="text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-lime hover:text-mint">
          Login
        </Link>
      </p>
    </form>
  );
}
