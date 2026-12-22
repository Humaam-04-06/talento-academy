import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { PasswordField } from '@/components/ui/PasswordField';
import { PasswordChecklist } from '@/features/authentication/PasswordChecklist';
import type { AdmissionFormValues } from '@/features/admissions/types';
import { PASSWORD_HINT } from '@/utils/validation';

interface AccountStepProps {
  values: AdmissionFormValues;
  errors: Record<string, string>;
  onChange: (patch: Partial<AdmissionFormValues>) => void;
}

export function AccountStep({ values, errors, onChange }: AccountStepProps) {
  return (
    <div className="grid gap-5">
      <Input label="Email address" type="email" value={values.email} disabled />
      <PasswordField
        label="Password"
        value={values.password}
        error={errors.password}
        hint={PASSWORD_HINT}
        onChange={(event) => onChange({ password: event.target.value })}
      />
      <PasswordChecklist password={values.password} />
      <PasswordField
        label="Confirm password"
        value={values.confirmPassword}
        error={errors.confirmPassword}
        onChange={(event) => onChange({ confirmPassword: event.target.value })}
      />
      <Checkbox
        label="I consent to Talento Academy processing this admission application."
        checked={values.consent}
        error={errors.consent}
        onChange={(event) => onChange({ consent: event.target.checked })}
      />
    </div>
  );
}
