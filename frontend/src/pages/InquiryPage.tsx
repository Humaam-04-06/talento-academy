import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Container } from '@/components/ui/Container';
import { Input } from '@/components/ui/Input';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Select } from '@/components/ui/Select';
import { SuccessState } from '@/components/ui/SuccessState';
import { Textarea } from '@/components/ui/Textarea';

const inquirySchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  interest: z.string().min(1, 'Choose an interest'),
  goal: z.string().min(10, 'Share a short learning goal'),
  consent: z.boolean().refine((value) => value, 'Consent is required'),
});

type InquiryValues = z.infer<typeof inquirySchema>;

export function InquiryPage() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<InquiryValues>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      name: '',
      email: '',
      interest: '',
      goal: '',
      consent: false,
    },
  });

  return (
    <Container className="max-w-2xl py-16 md:py-24">
      <SectionHeading
        eyebrow="Admissions"
        title="Send an inquiry"
        description="This form validates locally and will submit to the inquiry API later."
      />
      {submitted ? (
        <SuccessState
          title="Inquiry form is valid"
          description="No request was sent. Backend submission will be connected in a later task."
        />
      ) : (
        <form
          className="grid gap-5"
          onSubmit={handleSubmit(() => setSubmitted(true))}
          noValidate
        >
          <Input label="Full name" error={errors.name?.message} {...register('name')} />
          <Input
            label="Email"
            type="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Select
            label="Interest"
            error={errors.interest?.message}
            options={[
              { label: 'Select an option', value: '' },
              { label: 'Course', value: 'course' },
              { label: 'Workshop', value: 'workshop' },
            ]}
            {...register('interest')}
          />
          <Textarea label="Learning goal" error={errors.goal?.message} {...register('goal')} />
          <Checkbox
            label="I consent to being contacted about this inquiry."
            error={errors.consent?.message}
            {...register('consent')}
          />
          <Button type="submit" loading={isSubmitting}>
            Submit inquiry
          </Button>
        </form>
      )}
    </Container>
  );
}
