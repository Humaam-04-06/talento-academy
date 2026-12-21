import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { AdmissionFormValues, EducationLevel } from '@/features/admissions/types';

interface EducationStepProps {
  values: AdmissionFormValues;
  errors: Record<string, string>;
  onChange: (patch: Partial<AdmissionFormValues>) => void;
}

export function EducationStep({ values, errors, onChange }: EducationStepProps) {
  return (
    <div className="grid gap-5">
      <Select
        label="Education level"
        value={values.educationLevel}
        error={errors.educationLevel}
        onChange={(event) => onChange({ educationLevel: event.target.value as EducationLevel | '' })}
        options={[
          { label: 'Select an option', value: '' },
          { label: 'Matric', value: 'matric' },
          { label: 'Intermediate', value: 'intermediate' },
          { label: 'Bachelors', value: 'bachelors' },
          { label: 'Masters', value: 'masters' },
          { label: 'Other', value: 'other' },
        ]}
      />
      <Input
        label="Institution name"
        value={values.institutionName}
        error={errors.institutionName}
        onChange={(event) => onChange({ institutionName: event.target.value })}
      />
      <Input
        label="Passing year"
        value={values.passingYear}
        error={errors.passingYear}
        onChange={(event) => onChange({ passingYear: event.target.value })}
      />
    </div>
  );
}
