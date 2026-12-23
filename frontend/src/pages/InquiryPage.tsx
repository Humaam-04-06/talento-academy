import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { BookOpen, MessageSquareText, Radio, Trophy } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Container } from '@/components/ui/Container';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { SuccessState } from '@/components/ui/SuccessState';
import { Textarea } from '@/components/ui/Textarea';
import { TinctureButton } from '@/components/ui/TinctureButton';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { ApiError, apiRequest } from '@/services/api';
import { fadeUp, transitionSlow } from '@/utils/motion';

const inquirySchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(100, 'Name cannot exceed 100 characters'),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
  subject: z.string().trim().min(3, 'Enter a subject of at least 3 characters').max(120, 'Subject cannot exceed 120 characters'),
  message: z.string().trim().min(10, 'Write a message of at least 10 characters').max(2000, 'Message cannot exceed 2000 characters'),
  consent: z.boolean().refine((value) => value, 'Consent is required'),
});

type InquiryValues = z.infer<typeof inquirySchema>;

const topics = [
  { icon: BookOpen, title: 'Course guidance', copy: 'Ask which lower-budget course fits the skill you want to learn.' },
  { icon: Radio, title: 'Workshops and webinars', copy: 'Ask about a short session, a live webinar, or the next learning format.' },
  { icon: Trophy, title: 'Competitions', copy: 'Ask how category competitions work and when a student can take part.' },
  { icon: MessageSquareText, title: 'General academy help', copy: 'Send admission, account, or platform questions through the same form.' },
];

export function InquiryPage() {
  const reduced = usePrefersReducedMotion();
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<InquiryValues>({
    resolver: zodResolver(inquirySchema),
    mode: 'onBlur',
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
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />
        <div className="login-orb pointer-events-none absolute -right-10 top-8 h-56 w-56 rounded-full bg-lime/15 blur-3xl" />
        <Container className="relative py-16 md:py-20">
          <motion.div
            initial={reduced ? false : 'hidden'}
            animate="show"
            variants={fadeUp}
            transition={transitionSlow}
            className="max-w-3xl"
          >
            <Badge>Contact</Badge>
            <h1 className="mt-5 font-display text-4xl leading-[0.95] tracking-tight md:text-6xl">
              Tell the academy what you want to learn.
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted">
              Use this page for course questions, workshop or webinar interest, competition details, or admission help.
              The form sends your message to the academy inquiry service.
            </p>
          </motion.div>
        </Container>
      </section>

      <Container className="grid gap-8 py-12 md:py-16 lg:grid-cols-[0.9fr_1.1fr]">
        <motion.aside
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitionSlow}
          className="grid gap-4"
        >
          {topics.map((topic, index) => (
            <motion.article
              key={topic.title}
              initial={reduced ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...transitionSlow, delay: index * 0.06 }}
              className="rounded-[24px] border border-line bg-charcoal p-5 transition duration-300 hover:-translate-y-0.5 hover:border-lime/40"
            >
              <topic.icon className="h-5 w-5 text-lime" />
              <h2 className="mt-3 font-display text-2xl">{topic.title}</h2>
              <p className="mt-2 text-sm text-muted">{topic.copy}</p>
            </motion.article>
          ))}
        </motion.aside>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transitionSlow, delay: 0.08 }}
        >
          {submitted ? (
            <SuccessState
              title="Inquiry received"
              description="The academy server accepted your inquiry. Keep the same email available for the reply."
            />
          ) : (
            <form className="grid gap-5 rounded-[32px] border border-line bg-charcoal p-6 md:p-8" onSubmit={onSubmit} noValidate>
              <div>
                <h2 className="font-display text-3xl">Send a message</h2>
                <p className="mt-2 text-sm text-muted">Name, email, subject, and a short message are enough to start.</p>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <Input label="Full name" error={errors.name?.message} {...register('name')} />
                <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
              </div>
              <Input label="Subject" error={errors.subject?.message} {...register('subject')} />
              <Textarea label="Message" error={errors.message?.message} {...register('message')} />
              <Checkbox
                label="I consent to being contacted about this inquiry."
                error={errors.consent?.message}
                {...register('consent')}
              />
              <FormError message={formError} />
              <div className="flex justify-start">
                <TinctureButton
                  type="submit"
                  label={isSubmitting ? 'Submitting...' : 'Submit inquiry'}
                  loading={isSubmitting}
                  size="md"
                  width={1160}
                  className="w-[250px]"
                />
              </div>
            </form>
          )}
        </motion.div>
      </Container>
    </div>
  );
}
