import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { SuccessState } from '@/components/ui/SuccessState';
import { validateAdmissionStep } from '@/features/admissions/admissionValidation';
import { AccountStep } from '@/features/admissions/steps/AccountStep';
import { CourseSelectionStep } from '@/features/admissions/steps/CourseSelectionStep';
import { DocumentsStep } from '@/features/admissions/steps/DocumentsStep';
import { EducationStep } from '@/features/admissions/steps/EducationStep';
import { PersonalDetailsStep } from '@/features/admissions/steps/PersonalDetailsStep';
import { ReviewSubmitStep } from '@/features/admissions/steps/ReviewSubmitStep';
import {
  emptyAdmissionFiles,
  emptyAdmissionValues,
  type AdmissionFiles,
  type AdmissionFormValues,
  type AdmissionSubmissionResult,
} from '@/features/admissions/types';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import { submitAdmissionApplication } from '@/services/admissionApi';
import { fetchPublishedCourses } from '@/services/courseApi';
import { cn } from '@/utils/cn';

const steps = ['Personal', 'Documents', 'Education', 'Course', 'Account', 'Review'];

export function AdmissionWizard() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const prefilledCourseId = searchParams.get('courseId') ?? '';
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<AdmissionFormValues>(() => ({
    ...emptyAdmissionValues(),
    courseId: prefilledCourseId,
  }));
  const [files, setFiles] = useState<AdmissionFiles>(emptyAdmissionFiles);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AdmissionSubmissionResult>();

  const coursesQuery = useQuery({
    queryKey: ['admission-courses'],
    queryFn: fetchPublishedCourses,
  });

  const selectedCourse = useMemo(
    () => (coursesQuery.data ?? []).find((course) => course.id === values.courseId),
    [coursesQuery.data, values.courseId]
  );

  const updateValues = (patch: Partial<AdmissionFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
  };

  const updateAddress = (
    key: 'currentAddress' | 'permanentAddress',
    field: keyof AdmissionFormValues['currentAddress'],
    value: string
  ) => {
    setValues((current) => ({
      ...current,
      [key]: { ...current[key], [field]: value },
    }));
  };

  const goNext = () => {
    const nextErrors = validateAdmissionStep(step, values, files);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const submit = async () => {
    const nextErrors = validateAdmissionStep(5, values, files);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFormError(undefined);
    try {
      const submission = await submitAdmissionApplication(values, files);
      if (!submission.applicationId) {
        throw new ApiError('The admission service did not return an application ID.', 502, 'ADMISSION_INVALID_RESPONSE');
      }
      setResult(submission);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'The admission service is not available yet. Your application was not submitted.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="grid gap-6">
        <SuccessState
          title="Application submitted"
          description={`Application ID ${result.applicationId} is ${result.status.replaceAll('_', ' ').toLowerCase()}. Account creation does not mean admission approval or course enrollment.`}
        />
        <div className="rounded-[28px] border border-line bg-charcoal p-6 text-sm text-muted">
          <p>Submitted: {new Date(result.submittedAt).toLocaleString()}</p>
          <p className="mt-2">You can log in later to track this application.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/login" className="text-lime">
              Login
            </Link>
            {isAuthenticated ? (
              <Link to="/student/admission" className="text-lime">
                View admission status
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[32px] border border-line bg-charcoal p-6 md:p-8">
      <ol className="mb-8 grid grid-cols-2 gap-2 md:grid-cols-6">
        {steps.map((label, index) => (
          <li
            key={label}
            className={cn(
              'rounded-full px-3 py-2 text-center text-xs font-semibold',
              index === step ? 'bg-lime text-matte' : 'bg-olive text-muted'
            )}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <PersonalDetailsStep
          values={values}
          errors={errors}
          onChange={updateValues}
          onAddressChange={updateAddress}
        />
      ) : null}
      {step === 1 ? (
        <DocumentsStep files={files} errors={errors} onChange={(patch) => setFiles((current) => ({ ...current, ...patch }))} />
      ) : null}
      {step === 2 ? <EducationStep values={values} errors={errors} onChange={updateValues} /> : null}
      {step === 3 ? (
        <CourseSelectionStep
          values={values}
          errors={errors}
          courses={coursesQuery.data ?? []}
          loading={coursesQuery.isLoading}
          loadError={coursesQuery.isError}
          onRetry={() => {
            void coursesQuery.refetch();
          }}
          onChange={updateValues}
        />
      ) : null}
      {step === 4 ? <AccountStep values={values} errors={errors} onChange={updateValues} /> : null}
      {step === 5 ? (
        <ReviewSubmitStep
          values={values}
          files={files}
          course={selectedCourse}
          errors={errors}
          onEdit={setStep}
          onChange={updateValues}
        />
      ) : null}

      <div className="mt-6">
        <FormError message={formError} />
      </div>
      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <Button variant="outline" disabled={step === 0 || submitting} onClick={() => setStep((current) => Math.max(current - 1, 0))}>
          Back
        </Button>
        {step < steps.length - 1 ? (
          <Button onClick={goNext}>Continue</Button>
        ) : (
          <Button loading={submitting} onClick={() => void submit()}>
            Submit application
          </Button>
        )}
      </div>
    </div>
  );
}
