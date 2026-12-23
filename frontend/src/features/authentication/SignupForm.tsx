import { zodResolver } from '@hookform/resolvers/zod';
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
import { PasswordChecklist } from '@/features/authentication/PasswordChecklist';
import { PASSWORD_HINT, validatePassword } from '@/utils/validation';
import { ApiError } from '@/services/api';

const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(100, 'Name cannot exceed 100 characters'),
    email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
    password: z.string().superRefine((value, ctx) => {
      const message = validatePassword(value);
      if (message) ctx.addIssue({ code: 'custom', message });
    }),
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
        hint={PASSWORD_HINT}
        error={errors.password?.message}
        {...register('password')}
      />
      <PasswordChecklist password={password} />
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
      <div className="flex justify-center sm:justify-start">
        <TinctureButton
          type="submit"
          label={isSubmitting ? 'Creating...' : 'Create account'}
          loading={isSubmitting}
          size="lg"
          width={1180}
          className="w-[260px]"
        />
      </div>
      <p className="text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-lime hover:text-mint">
          Login
        </Link>
      </p>
    </form>
  );
}
