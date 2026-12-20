import type { AdmissionFiles, AdmissionFormValues } from '@/features/admissions/types';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCUMENT_TYPES = [...IMAGE_TYPES, 'application/pdf'];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

function required(value: string, message: string): string | undefined {
  return value.trim() ? undefined : message;
}

function addressErrors(prefix: string, address: AdmissionFormValues['currentAddress']): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!address.house.trim()) errors[`${prefix}.house`] = 'Enter house or flat';
  if (!address.street.trim()) errors[`${prefix}.street`] = 'Enter street';
  if (!address.area.trim()) errors[`${prefix}.area`] = 'Enter area';
  if (!address.city.trim()) errors[`${prefix}.city`] = 'Enter city';
  if (!address.province.trim()) errors[`${prefix}.province`] = 'Enter province';
  return errors;
}

function fileError(file: File | null, requiredFile: boolean, imagesOnly: boolean, label: string): string | undefined {
  if (!file) {
    return requiredFile ? `Upload ${label}` : undefined;
  }
  const allowed = imagesOnly ? IMAGE_TYPES : DOCUMENT_TYPES;
  if (!allowed.includes(file.type)) {
    return `${label} must be ${imagesOnly ? 'a JPG, PNG, or WEBP image' : 'a PDF or image file'}`;
  }
  const max = imagesOnly ? MAX_PHOTO_BYTES : MAX_DOCUMENT_BYTES;
  if (file.size > max) {
    return `${label} must be ${imagesOnly ? '2 MB' : '5 MB'} or smaller`;
  }
  return undefined;
}

export function validateAdmissionStep(
  step: number,
  values: AdmissionFormValues,
  files: AdmissionFiles
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 0) {
    errors.fullName = required(values.fullName, 'Enter your full legal name') ?? '';
    errors.guardianName = required(values.guardianName, "Enter father's or guardian's full name") ?? '';
    errors.dateOfBirth = required(values.dateOfBirth, 'Enter your date of birth') ?? '';
    errors.gender = required(values.gender, 'Select a gender option') ?? '';
    errors.mobileNumber = required(values.mobileNumber, 'Enter a mobile number') ?? '';
    errors.email = /^\S+@\S+\.\S+$/.test(values.email) ? '' : 'Enter a valid email address';
    Object.assign(errors, addressErrors('currentAddress', values.currentAddress));
    if (!values.sameAsCurrent) {
      Object.assign(errors, addressErrors('permanentAddress', values.permanentAddress));
    }
  }

  if (step === 1) {
    errors.photograph = fileError(files.photograph, true, true, 'a profile photograph') ?? '';
    errors.identityDocument = fileError(files.identityDocument, true, false, 'an identity document') ?? '';
    errors.transcript = fileError(files.transcript, true, false, 'the latest transcript or result card') ?? '';
    errors.previousCertificate = fileError(files.previousCertificate, false, false, 'the previous certificate') ?? '';
    errors.supportingDocument = fileError(files.supportingDocument, false, false, 'the supporting document') ?? '';
  }

  if (step === 2) {
    errors.highestEducation = required(values.highestEducation, 'Select the highest education level') ?? '';
    errors.institutionName = required(values.institutionName, 'Enter the institution name') ?? '';
    errors.qualification = required(values.qualification, 'Enter the qualification or program') ?? '';
  }

  if (step === 3) {
    errors.courseId = required(values.courseId, 'Select a published course that is open for admission') ?? '';
    errors.learningGoals = values.learningGoals.trim().length >= 10 ? '' : 'Share a short learning goal';
  }

  if (step === 4) {
    errors.password = values.password.length >= 6 ? '' : 'Password must be at least 6 characters';
    errors.confirmPassword = values.password === values.confirmPassword ? '' : 'Passwords must match';
    errors.termsAccepted = values.termsAccepted ? '' : 'Accept the terms and conditions';
    errors.privacyAccepted = values.privacyAccepted ? '' : 'Acknowledge the privacy policy';
  }

  if (step === 5) {
    errors.declarationAccepted = values.declarationAccepted ? '' : 'Confirm that the information is accurate';
  }

  return Object.fromEntries(Object.entries(errors).filter(([, message]) => Boolean(message)));
}
