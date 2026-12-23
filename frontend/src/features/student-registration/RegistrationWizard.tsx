import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { PasswordField } from '@/components/ui/PasswordField';
import { SuccessState } from '@/components/ui/SuccessState';
import { Textarea } from '@/components/ui/Textarea';
import { TinctureButton } from '@/components/ui/TinctureButton';
import { learningGoals, learningInterests } from '@/data/demoContent';
import { useAuth } from '@/features/authentication/AuthProvider';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { PasswordChecklist } from '@/features/authentication/PasswordChecklist';
import { ApiError } from '@/services/api';
import { PASSWORD_HINT, validatePassword } from '@/utils/validation';
import { cn } from '@/utils/cn';
import { transitionBase } from '@/utils/motion';

const PREFS_KEY = 'talento.registration.preferences';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(100, 'Name cannot exceed 100 characters'),
    email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
    password: z.string(),
    interests: z.array(z.string()).min(1, 'Choose at least one learning interest'),
    skillLevel: z.enum(['beginner', 'intermediate', 'advanced']),
    goals: z.array(z.string()).min(1, 'Choose at least one learning goal'),
    goalDetail: z.string().trim().min(10, 'Share a short learning objective of at least 10 characters').max(1000, 'Learning objective cannot exceed 1000 characters'),
    consent: z.boolean().refine((value) => value, 'Consent is required'),
  })
  .superRefine((values, ctx) => {
    if (values.password) {
      const message = validatePassword(values.password);
      if (message) {
        ctx.addIssue({
          code: 'custom',
          path: ['password'],
          message,
        });
      }
    }
  });

type RegistrationValues = z.infer<typeof schema>;

const steps = ['Personal information', 'Learning interests', 'Learning goals', 'Review and submit'];

export function RegistrationWizard() {
  const { isAuthenticated, user, register: createAccount } = useAuth();
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const [formError, setFormError] = useState<string>();

  const {
    register,
    handleSubmit,
    trigger,
    setError,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      password: '',
      interests: [],
      skillLevel: 'beginner',
      goals: [],
      goalDetail: '',
      consent: false,
    },
  });

  const values = watch();

  const stepFields = useMemo(() => {
    if (step === 0) return isAuthenticated ? (['name', 'email'] as const) : (['name', 'email', 'password'] as const);
    if (step === 1) return ['interests', 'skillLevel'] as const;
    if (step === 2) return ['goals', 'goalDetail'] as const;
    return ['consent'] as const;
  }, [isAuthenticated, step]);

  const toggleValue = (field: 'interests' | 'goals', id: string) => {
    const current = getValues(field);
    setValue(
      field,
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
      { shouldValidate: true }
    );
  };

  const goNext = async () => {
    const valid = await trigger(stepFields);
    if (!valid) return;
    if (step === 0 && !isAuthenticated) {
      const message = validatePassword(getValues('password'));
      if (message) {
        setError('password', { message });
        return;
      }
    }
    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const onSubmit = handleSubmit(async (formValues) => {
    setFormError(undefined);
    try {
      if (!isAuthenticated) {
        const passwordError = validatePassword(formValues.password);
        if (passwordError) {
          setFormError(passwordError);
          setStep(0);
          return;
        }
        await createAccount({
          name: formValues.name,
          email: formValues.email,
          password: formValues.password,
        });
      }

      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          interests: formValues.interests,
          skillLevel: formValues.skillLevel,
          goals: formValues.goals,
          goalDetail: formValues.goalDetail,
        })
      );
      setComplete(true);
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Unable to complete registration right now.');
    }
  });

  if (complete) {
    return (
      <SuccessState
        title="Welcome to Talento Academy"
        description="Your student account is ready. Learning interests and goals were saved on this device for your onboarding notes. The academy account currently stores name, email, and password only."
      />
    );
  }

  return (
    <div>
      <ol className="mb-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {steps.map((label, index) => (
          <li
            key={label}
            className={cn(
              'rounded-2xl border px-3 py-3 text-sm',
              index === step ? 'border-lime bg-olive text-warm' : 'border-line text-muted'
            )}
          >
            <span className="block text-xs uppercase tracking-[0.16em]">Step {index + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <form onSubmit={onSubmit} noValidate>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={reduced ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -12 }}
            transition={transitionBase}
            className="grid gap-5"
          >
            {step === 0 ? (
              <>
                <Input label="Full name" error={errors.name?.message} {...register('name')} />
                <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
                {isAuthenticated ? (
                  <p className="text-sm text-muted">
                    You are signed in as {user?.email}. Account details stay unchanged during this onboarding.
                  </p>
                ) : (
                  <>
                    <PasswordField
                      label="Password"
                      hint={PASSWORD_HINT}
                      error={errors.password?.message}
                      {...register('password')}
                    />
                    <PasswordChecklist password={watch('password')} />
                  </>
                )}
              </>
            ) : null}

            {step === 1 ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  {learningInterests.map((interest) => {
                    const selected = values.interests.includes(interest.id);
                    return (
                      <button
                        key={interest.id}
                        type="button"
                        onClick={() => toggleValue('interests', interest.id)}
                        className={cn(
                          'rounded-[22px] border p-4 text-left transition',
                          selected ? 'border-lime bg-olive' : 'border-line bg-charcoal hover:border-mint/40'
                        )}
                      >
                        <span className="block font-semibold">{interest.label}</span>
                        <span className="mt-1 block text-sm text-muted">{interest.detail}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.interests?.message ? <p className="text-sm text-red-300">{errors.interests.message}</p> : null}
                <div className="grid gap-2">
                  <p className="text-sm font-medium">Current skill level</p>
                  <div className="flex flex-wrap gap-2">
                    {(['beginner', 'intermediate', 'advanced'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setValue('skillLevel', level, { shouldValidate: true })}
                        className={cn(
                          'rounded-full border px-4 py-2 text-sm capitalize',
                          values.skillLevel === level ? 'border-lime bg-lime text-matte' : 'border-line text-warm'
                        )}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  {learningGoals.map((goal) => {
                    const selected = values.goals.includes(goal.id);
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => toggleValue('goals', goal.id)}
                        className={cn(
                          'rounded-[22px] border p-4 text-left',
                          selected ? 'border-lime bg-olive' : 'border-line bg-charcoal'
                        )}
                      >
                        {goal.label}
                      </button>
                    );
                  })}
                </div>
                {errors.goals?.message ? <p className="text-sm text-red-300">{errors.goals.message}</p> : null}
                <Textarea
                  label="What do you want to learn?"
                  error={errors.goalDetail?.message}
                  {...register('goalDetail')}
                />
              </>
            ) : null}

            {step === 3 ? (
              <div className="grid gap-4 rounded-[24px] border border-line bg-charcoal p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted">Personal information</p>
                    <p className="mt-1">{values.name}</p>
                    <p className="text-muted">{values.email}</p>
                  </div>
                  <button type="button" className="text-sm text-lime" onClick={() => setStep(0)}>
                    Edit
                  </button>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted">Learning interests</p>
                    <p className="mt-1 capitalize">{values.skillLevel}</p>
                    <p className="text-muted">
                      {values.interests
                        .map((id) => learningInterests.find((item) => item.id === id)?.label ?? id)
                        .join(', ')}
                    </p>
                  </div>
                  <button type="button" className="text-sm text-lime" onClick={() => setStep(1)}>
                    Edit
                  </button>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted">Learning goals</p>
                    <p className="mt-1">{values.goalDetail}</p>
                  </div>
                  <button type="button" className="text-sm text-lime" onClick={() => setStep(2)}>
                    Edit
                  </button>
                </div>
                <Checkbox
                  label="I agree to share these details with Talento Academy."
                  error={errors.consent?.message}
                  {...register('consent')}
                />
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <FormError message={formError} />

        <div className="mt-8 flex flex-col-reverse items-center gap-4 md:flex-row md:justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0 || isSubmitting}
            onClick={() => setStep((current) => Math.max(current - 1, 0))}
          >
            Back
          </Button>
          {step < steps.length - 1 ? (
            <TinctureButton label="Continue" onClick={goNext} size="md" width={980} />
          ) : (
            <TinctureButton
              type="submit"
              label={isSubmitting ? 'Submitting...' : 'Submit registration'}
              loading={isSubmitting}
              size="md"
              width={1320}
              className="w-[270px]"
            />
          )}
        </div>
      </form>

      <p className="mt-6 text-sm text-muted">
        Already registered?{' '}
        <Link to="/login" className="text-lime">
          Login
        </Link>
      </p>
    </div>
  );
}
