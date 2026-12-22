import type { AdmissionFiles, AdmissionFormValues } from '@/features/admissions/types';
import { validateConfirmPassword, validateEmail, validateName, validatePassword, validatePhone } from '@/utils/validation';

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
    errors.fullName = validateName(values.fullName) ?? '';
    errors.mobile = validatePhone(values.mobile, true) ?? '';
    errors.email = validateEmail(values.email) ?? '';
    errors.city = required(values.city, 'Enter your city') ?? '';
    if (values.city.trim() && values.city.trim().length < 2) errors.city = 'Enter a valid city';
    if (values.city.trim().length > 80) errors.city = 'City cannot exceed 80 characters';
    if (values.cnic.trim() && !/^[A-Za-z0-9-]{5,30}$/.test(values.cnic.trim())) {
      errors.cnic = 'Enter a valid CNIC or B-Form number';
    }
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
    if (values.institutionName.trim() && values.institutionName.trim().length < 2) {
      errors.institutionName = 'Institution name must be at least 2 characters';
    }
    if (values.institutionName.trim().length > 120) {
      errors.institutionName = 'Institution name cannot exceed 120 characters';
    }
    const year = Number(values.passingYear);
    errors.passingYear =
      Number.isInteger(year) && year >= 1950 && year <= currentYear + 2 ? '' : 'Enter a valid passing year';
  }

  if (step === 3) {
    errors.courseId = required(values.courseId, 'Select a published course that is open for admission') ?? '';
    if (values.learningGoal.trim().length > 1000) errors.learningGoal = 'Learning goal cannot exceed 1000 characters';
  }

  if (step === 4) {
    errors.password = validatePassword(values.password) ?? '';
    errors.confirmPassword = validateConfirmPassword(values.password, values.confirmPassword) ?? '';
    errors.consent = values.consent ? '' : 'Accept consent to submit the application';
  }

  if (step === 5) {
    errors.consent = values.consent ? '' : 'Confirm consent before submitting';
  }

  return Object.fromEntries(Object.entries(errors).filter(([, message]) => Boolean(message)));
}
