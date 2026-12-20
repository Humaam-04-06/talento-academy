import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { PasswordField } from '@/components/ui/PasswordField';
import type { AdmissionFormValues } from '@/features/admissions/types';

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
        hint="Use at least 6 characters. The academy backend will enforce the final password policy."
        onChange={(event) => onChange({ password: event.target.value })}
      />
      <PasswordField
        label="Confirm password"
        value={values.confirmPassword}
        error={errors.confirmPassword}
        onChange={(event) => onChange({ confirmPassword: event.target.value })}
      />
      <Checkbox
        label="I accept the terms and conditions."
        checked={values.termsAccepted}
        error={errors.termsAccepted}
        onChange={(event) => onChange({ termsAccepted: event.target.checked })}
      />
      <Checkbox
        label="I acknowledge the privacy policy."
        checked={values.privacyAccepted}
        error={errors.privacyAccepted}
        onChange={(event) => onChange({ privacyAccepted: event.target.checked })}
      />
      <Checkbox
        label="I would like to receive optional academy updates."
        checked={values.marketingConsent}
        onChange={(event) => onChange({ marketingConsent: event.target.checked })}
      />
    </div>
  );
}
