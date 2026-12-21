import type { AdmissionFiles, AdmissionFormValues } from '@/features/admissions/types';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const DOCUMENT_TYPES = [...IMAGE_TYPES, 'application/pdf'];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const EDUCATION_LEVELS = ['matric', 'intermediate', 'bachelors', 'masters', 'other'];

function required(value: string, message: string): string | undefined {
  return value.trim() ? undefined : message;
}

function fileError(file: File | null, requiredFile: boolean, imagesOnly: boolean, label: string): string | undefined {
  if (!file) {
    return requiredFile ? `Upload ${label}` : undefined;
  }
  const allowed = imagesOnly ? IMAGE_TYPES : DOCUMENT_TYPES;
  if (!allowed.includes(file.type)) {
    return `${label} must be ${imagesOnly ? 'a JPG, PNG, WEBP, or GIF image' : 'a PDF or image file'}`;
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
  const currentYear = new Date().getFullYear();

  if (step === 0) {
    errors.fullName =
      values.fullName.trim().length >= 2 && values.fullName.trim().length <= 100
        ? ''
        : 'Enter your full name (2-100 characters)';
    errors.mobile =
      values.mobile.trim().length >= 7 && values.mobile.trim().length <= 20 ? '' : 'Enter a valid mobile number';
    errors.email = /^\S+@\S+\.\S+$/.test(values.email) ? '' : 'Enter a valid email address';
    errors.city = required(values.city, 'Enter your city') ?? '';
    if (values.cnic.trim().length > 30) errors.cnic = 'CNIC cannot exceed 30 characters';
  }

  if (step === 1) {
    errors.profilePhoto = fileError(files.profilePhoto, false, true, 'a profile photograph') ?? '';
    errors.identityOrEducationDocument =
      fileError(files.identityOrEducationDocument, false, false, 'an identity or education document') ?? '';
  }

  if (step === 2) {
    errors.educationLevel = EDUCATION_LEVELS.includes(values.educationLevel) ? '' : 'Select an education level';
    errors.institutionName = required(values.institutionName, 'Enter the institution name') ?? '';
    const year = Number(values.passingYear);
    errors.passingYear =
      Number.isInteger(year) && year >= 1950 && year <= currentYear + 2 ? '' : 'Enter a valid passing year';
  }

  if (step === 3) {
    errors.courseId = required(values.courseId, 'Select a published course that is open for admission') ?? '';
    if (values.learningGoal.trim().length > 1000) errors.learningGoal = 'Learning goal cannot exceed 1000 characters';
  }

  if (step === 4) {
    errors.password = values.password.length >= 6 ? '' : 'Password must be at least 6 characters';
    errors.confirmPassword = values.password === values.confirmPassword ? '' : 'Passwords must match';
    errors.consent = values.consent ? '' : 'Accept consent to submit the application';
  }

  if (step === 5) {
    errors.consent = values.consent ? '' : 'Confirm consent before submitting';
  }

  return Object.fromEntries(Object.entries(errors).filter(([, message]) => Boolean(message)));
}
