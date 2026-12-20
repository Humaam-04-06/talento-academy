import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Container } from '@/components/ui/Container';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { PageHero } from '@/components/ui/PageHero';
import { Select } from '@/components/ui/Select';
import { SuccessState } from '@/components/ui/SuccessState';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError, apiRequest } from '@/services/api';

const inquirySchema = z.object({
  studentName: z.string().min(2, 'Enter your full name'),
  studentEmail: z.string().email('Enter a valid email'),
  studentPhone: z.string().optional(),
  interest: z.string().min(1, 'Choose an interest'),
  learningGoal: z.string().min(10, 'Share a short learning goal'),
  consent: z.boolean().refine((value) => value, 'Consent is required'),
});

type InquiryValues = z.infer<typeof inquirySchema>;

export function InquiryPage() {
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<InquiryValues>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      studentName: '',
      studentEmail: '',
      studentPhone: '',
      interest: '',
      learningGoal: '',
      consent: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await apiRequest('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          studentName: values.studentName,
          studentEmail: values.studentEmail,
          studentPhone: values.studentPhone || undefined,
          learningGoal: values.learningGoal,
          consent: values.consent,
        }),
      });
      setSubmitted(true);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'The inquiry service is not available yet. Your message was not sent.'
      );
    }
  });

  return (
    <div>
      <PageHero
        eyebrow="Contact"
        title="Contact Talento Academy"
        description="Send a message with your name, email, and learning goal. The form uses the academy inquiry service and will report clearly if that service is unavailable."
      />
      <Container className="max-w-2xl py-12 md:py-16">
        {submitted ? (
          <SuccessState
            title="Inquiry received"
            description="The academy server accepted your inquiry."
          />
        ) : (
          <form className="grid gap-5 rounded-[28px] border border-line bg-charcoal p-6" onSubmit={onSubmit} noValidate>
            <Input label="Full name" error={errors.studentName?.message} {...register('studentName')} />
            <Input
              label="Email"
              type="email"
              error={errors.studentEmail?.message}
              {...register('studentEmail')}
            />
            <Input label="Phone number" error={errors.studentPhone?.message} {...register('studentPhone')} />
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
            <Textarea label="Learning goal" error={errors.learningGoal?.message} {...register('learningGoal')} />
            <Checkbox
              label="I consent to being contacted about this inquiry."
              error={errors.consent?.message}
              {...register('consent')}
            />
            <FormError message={formError} />
            <Button type="submit" loading={isSubmitting}>
              Submit inquiry
            </Button>
          </form>
        )}
      </Container>
    </div>
  );
}
