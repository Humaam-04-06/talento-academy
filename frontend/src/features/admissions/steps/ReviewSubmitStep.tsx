import { Checkbox } from '@/components/ui/Checkbox';
import type { AdmissionFiles, AdmissionFormValues } from '@/features/admissions/types';
import type { Course } from '@/types/catalogue';

interface ReviewSubmitStepProps {
  values: AdmissionFormValues;
  files: AdmissionFiles;
  course?: Course;
  errors: Record<string, string>;
  onEdit: (step: number) => void;
  onChange: (patch: Partial<AdmissionFormValues>) => void;
}

function ReviewBlock({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: number;
  onEdit: (step: number) => void;
  children: string;
}) {
  return (
    <section className="rounded-[24px] border border-line p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-warm">{title}</h3>
        <button type="button" className="text-sm text-lime" onClick={() => onEdit(step)}>
          Edit
        </button>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{children}</p>
    </section>
  );
}

export function ReviewSubmitStep({ values, files, course, errors, onEdit, onChange }: ReviewSubmitStepProps) {
  return (
    <div className="grid gap-4">
      <ReviewBlock title="Personal information" step={0} onEdit={onEdit}>
        {`${values.fullName}\n${values.email}\n${values.countryCode} ${values.mobileNumber}\n${values.currentAddress.city}`}
      </ReviewBlock>
      <ReviewBlock title="Documents" step={1} onEdit={onEdit}>
        {[
          files.photograph?.name,
          files.identityDocument?.name,
          files.transcript?.name,
          files.previousCertificate?.name,
          files.supportingDocument?.name,
        ]
          .filter(Boolean)
          .join('\n') || 'No documents selected'}
      </ReviewBlock>
      <ReviewBlock title="Education" step={2} onEdit={onEdit}>
        {`${values.highestEducation}\n${values.institutionName}\n${values.qualification}`}
      </ReviewBlock>
      <ReviewBlock title="Course" step={3} onEdit={onEdit}>
        {course ? `${course.title}\n${course.level} · ${course.duration}` : 'No course selected'}
      </ReviewBlock>
      <ReviewBlock title="Account" step={4} onEdit={onEdit}>
        {`${values.email}\nPassword provided`}
      </ReviewBlock>
      <Checkbox
        label="I confirm that the information in this application is accurate."
        checked={values.declarationAccepted}
        error={errors.declarationAccepted}
        onChange={(event) => onChange({ declarationAccepted: event.target.checked })}
      />
    </div>
  );
}
