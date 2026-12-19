import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Container } from '@/components/ui/Container';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SuccessState } from '@/components/ui/SuccessState';

const registerSchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters'),
  consent: z.boolean().refine((value) => value, 'Consent is required'),
});

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      consent: false,
    },
  });

  const onSubmit = async () => {
    setSubmitted(true);
  };

  return (
    <Container className="max-w-2xl py-16 md:py-24">
      <SectionHeading
        eyebrow="Student access"
        title="Register"
        description="Form architecture is ready. Account creation will connect to the backend later."
      />
      {submitted ? (
        <SuccessState
          title="Validation passed"
          description="This demo does not create an account yet. The form is ready for API integration."
        />
      ) : (
        <form className="grid gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input label="Full name" error={errors.name?.message} {...register('name')} />
          <Input
            label="Email"
            type="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Checkbox
            label="I agree to share these details with Talento Academy."
            error={errors.consent?.message}
            {...register('consent')}
          />
          <FormError message={errors.root?.message} />
          <Button type="submit" loading={isSubmitting}>
            Create account
          </Button>
        </form>
      )}
    </Container>
  );
}
