import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { AddressFields, AdmissionFormValues } from '@/features/admissions/types';

interface PersonalDetailsStepProps {
  values: AdmissionFormValues;
  errors: Record<string, string>;
  onChange: (patch: Partial<AdmissionFormValues>) => void;
  onAddressChange: (
    key: 'currentAddress' | 'permanentAddress',
    field: keyof AddressFields,
    value: string
  ) => void;
}

function AddressFieldsGroup({
  legend,
  prefix,
  address,
  errors,
  onAddressChange,
}: {
  legend: string;
  prefix: 'currentAddress' | 'permanentAddress';
  address: AddressFields;
  errors: Record<string, string>;
  onAddressChange: (
    key: 'currentAddress' | 'permanentAddress',
    field: keyof AddressFields,
    value: string
  ) => void;
}) {
  const update = (key: keyof AddressFields, value: string) => onAddressChange(prefix, key, value);

  return (
    <fieldset className="grid gap-4 rounded-[24px] border border-line p-4">
      <legend className="px-2 text-sm font-semibold text-mint">{legend}</legend>
      <Input label="House / flat" value={address.house} error={errors[`${prefix}.house`]} onChange={(event) => update('house', event.target.value)} />
      <Input label="Street" value={address.street} error={errors[`${prefix}.street`]} onChange={(event) => update('street', event.target.value)} />
      <Input label="Area" value={address.area} error={errors[`${prefix}.area`]} onChange={(event) => update('area', event.target.value)} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="City" value={address.city} error={errors[`${prefix}.city`]} onChange={(event) => update('city', event.target.value)} />
        <Input label="Province" value={address.province} error={errors[`${prefix}.province`]} onChange={(event) => update('province', event.target.value)} />
      </div>
      <Input label="Postal code" value={address.postalCode} onChange={(event) => update('postalCode', event.target.value)} />
    </fieldset>
  );
}

export function PersonalDetailsStep({ values, errors, onChange, onAddressChange }: PersonalDetailsStepProps) {
  return (
    <div className="grid gap-5">
      <Input label="Full legal name" value={values.fullName} error={errors.fullName} onChange={(event) => onChange({ fullName: event.target.value })} />
      <Input
        label="Father's / guardian's full name"
        value={values.guardianName}
        error={errors.guardianName}
        onChange={(event) => onChange({ guardianName: event.target.value })}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Date of birth"
          type="date"
          value={values.dateOfBirth}
          error={errors.dateOfBirth}
          onChange={(event) => onChange({ dateOfBirth: event.target.value })}
        />
        <Select
          label="Gender"
          value={values.gender}
          error={errors.gender}
          onChange={(event) => onChange({ gender: event.target.value })}
          options={[
            { label: 'Select an option', value: '' },
            { label: 'Female', value: 'female' },
            { label: 'Male', value: 'male' },
            { label: 'Prefer not to say', value: 'unspecified' },
          ]}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-[8rem_1fr]">
        <Input label="Country code" value={values.countryCode} onChange={(event) => onChange({ countryCode: event.target.value })} />
        <Input
          label="Mobile number"
          value={values.mobileNumber}
          error={errors.mobileNumber}
          onChange={(event) => onChange({ mobileNumber: event.target.value })}
        />
      </div>
      <Input label="Email address" type="email" value={values.email} error={errors.email} onChange={(event) => onChange({ email: event.target.value })} />
      <Input
        label="CNIC / B-Form or identity number"
        hint="Required or optional according to academy policy. This value is treated as sensitive."
        value={values.identityNumber}
        onChange={(event) => onChange({ identityNumber: event.target.value })}
      />
      <AddressFieldsGroup
        legend="Current address"
        prefix="currentAddress"
        address={values.currentAddress}
        errors={errors}
        onAddressChange={onAddressChange}
      />
      <Checkbox
        label="Permanent address is the same as current address"
        checked={values.sameAsCurrent}
        onChange={(event) => onChange({ sameAsCurrent: event.target.checked })}
      />
      {!values.sameAsCurrent ? (
        <AddressFieldsGroup
          legend="Permanent address"
          prefix="permanentAddress"
          address={values.permanentAddress}
          errors={errors}
          onAddressChange={onAddressChange}
        />
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        <Input label="Emergency contact name" value={values.emergencyName} onChange={(event) => onChange({ emergencyName: event.target.value })} />
        <Input
          label="Relationship"
          value={values.emergencyRelationship}
          onChange={(event) => onChange({ emergencyRelationship: event.target.value })}
        />
        <Input label="Emergency phone" value={values.emergencyPhone} onChange={(event) => onChange({ emergencyPhone: event.target.value })} />
      </div>
    </div>
  );
}
