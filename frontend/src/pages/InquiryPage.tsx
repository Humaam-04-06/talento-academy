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
import { SuccessState } from '@/components/ui/SuccessState';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError, apiRequest } from '@/services/api';

const inquirySchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  subject: z.string().min(3, 'Enter a subject'),
  message: z.string().min(10, 'Write a short message'),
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
      name: '',
      email: '',
      subject: '',
      message: '',
      consent: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await apiRequest('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          studentName: values.name,
          studentEmail: values.email,
          learningGoal: `Subject: ${values.subject}\n\n${values.message}`,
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
        description="Send a message with your name, email, subject, and message. The form uses the academy inquiry service and will report clearly if that service is unavailable."
      />
      <Container className="max-w-2xl py-12 md:py-16">
        {submitted ? (
          <SuccessState
            title="Inquiry received"
            description="The academy server accepted your inquiry."
          />
        ) : (
          <form className="grid gap-5 rounded-[28px] border border-line bg-charcoal p-6" onSubmit={onSubmit} noValidate>
            <Input label="Full name" error={errors.name?.message} {...register('name')} />
            <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
            <Input label="Subject" error={errors.subject?.message} {...register('subject')} />
            <Textarea label="Message" error={errors.message?.message} {...register('message')} />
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
