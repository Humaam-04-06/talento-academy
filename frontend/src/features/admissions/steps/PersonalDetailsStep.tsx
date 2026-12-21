import { Input } from '@/components/ui/Input';
import type { AdmissionFormValues } from '@/features/admissions/types';

interface PersonalDetailsStepProps {
  values: AdmissionFormValues;
  errors: Record<string, string>;
  onChange: (patch: Partial<AdmissionFormValues>) => void;
}

export function PersonalDetailsStep({ values, errors, onChange }: PersonalDetailsStepProps) {
  return (
    <div className="grid gap-5">
      <Input
        label="Full name"
        value={values.fullName}
        error={errors.fullName}
        onChange={(event) => onChange({ fullName: event.target.value })}
      />
      <Input
        label="Mobile number"
        value={values.mobile}
        error={errors.mobile}
        onChange={(event) => onChange({ mobile: event.target.value })}
      />
      <Input
        label="Email address"
        type="email"
        value={values.email}
        error={errors.email}
        onChange={(event) => onChange({ email: event.target.value })}
      />
      <Input
        label="CNIC / B-Form"
        hint="Optional. This value is treated as sensitive."
        value={values.cnic}
        error={errors.cnic}
        onChange={(event) => onChange({ cnic: event.target.value })}
      />
      <Input label="City" value={values.city} error={errors.city} onChange={(event) => onChange({ city: event.target.value })} />
    </div>
  );
}
