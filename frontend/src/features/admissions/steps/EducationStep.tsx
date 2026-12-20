import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type { AdmissionFormValues } from '@/features/admissions/types';

interface EducationStepProps {
  values: AdmissionFormValues;
  errors: Record<string, string>;
  onChange: (patch: Partial<AdmissionFormValues>) => void;
}

export function EducationStep({ values, errors, onChange }: EducationStepProps) {
  return (
    <div className="grid gap-5">
      <Select
        label="Highest education level"
        value={values.highestEducation}
        error={errors.highestEducation}
        onChange={(event) => onChange({ highestEducation: event.target.value })}
        options={[
          { label: 'Select an option', value: '' },
          { label: 'Matric / SSC', value: 'matric' },
          { label: 'Intermediate / HSSC', value: 'intermediate' },
          { label: 'Bachelor', value: 'bachelor' },
          { label: 'Master', value: 'master' },
          { label: 'Other', value: 'other' },
        ]}
      />
      <Input
        label="Institution / college / university"
        value={values.institutionName}
        error={errors.institutionName}
        onChange={(event) => onChange({ institutionName: event.target.value })}
      />
      <Input
        label="Degree / program / qualification"
        value={values.qualification}
        error={errors.qualification}
        onChange={(event) => onChange({ qualification: event.target.value })}
      />
      <Input
        label="Board / university"
        value={values.boardUniversity}
        onChange={(event) => onChange({ boardUniversity: event.target.value })}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Passing year" value={values.passingYear} onChange={(event) => onChange({ passingYear: event.target.value })} />
        <Input label="Marks / grade / CGPA" value={values.marksGrade} onChange={(event) => onChange({ marksGrade: event.target.value })} />
      </div>
      <Input
        label="Current employment / occupation"
        value={values.occupation}
        onChange={(event) => onChange({ occupation: event.target.value })}
      />
      <Textarea
        label="Prior technical knowledge or experience"
        value={values.priorKnowledge}
        onChange={(event) => onChange({ priorKnowledge: event.target.value })}
      />
    </div>
  );
}
