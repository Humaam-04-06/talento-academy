import mongoose from 'mongoose';
import { AdmissionStatus, EducationLevel } from '../../models/AdmissionApplication.model';

export const ALLOWED_ADMISSION_STATUSES: AdmissionStatus[] = [
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'MORE_INFO_REQUIRED',
];

export const EDUCATION_LEVELS: EducationLevel[] = [
  'matric',
  'intermediate',
  'bachelors',
  'masters',
  'other',
];

const ALLOWED_ADMISSION_FIELDS = new Set([
  'fullName',
  'mobile',
  'email',
  'cnic',
  'city',
  'profilePhoto',
  'identityOrEducationDocument',
  'educationLevel',
  'institutionName',
  'passingYear',
  'courseId',
  'learningGoal',
  'password',
  'confirmPassword',
  'consent',
]);

export interface SubmitAdmissionInput {
  fullName: string;
  mobile: string;
  email: string;
  cnic?: string;
  city: string;
  profilePhoto?: string;
  identityOrEducationDocument?: string;
  educationLevel: EducationLevel;
  institutionName: string;
  passingYear: number;
  courseId: string;
  learningGoal?: string;
  password: string;
  consent: boolean;
}

export function validateSubmitAdmissionBody(
  body: unknown
): { data?: SubmitAdmissionInput; error?: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }

  const record = body as Record<string, unknown>;

  // Reject any removed or unknown fields explicitly
  const unexpectedFields = Object.keys(record).filter((key) => !ALLOWED_ADMISSION_FIELDS.has(key));
  if (unexpectedFields.length > 0) {
    return {
      error: `Unexpected field(s) not allowed: ${unexpectedFields.join(', ')}`,
    };
  }

  // Step 1 — Personal Info
  const fullName = typeof record.fullName === 'string' ? record.fullName.trim() : '';
  const mobile = typeof record.mobile === 'string' ? record.mobile.trim() : '';
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const cnic = typeof record.cnic === 'string' ? record.cnic.trim() : '';
  const city = typeof record.city === 'string' ? record.city.trim() : '';

  if (fullName.length < 2 || fullName.length > 100) {
    return { error: 'fullName is required and must be between 2 and 100 characters' };
  }
  if (mobile.length < 7 || mobile.length > 20) {
    return { error: 'mobile is required and must be between 7 and 20 characters' };
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return { error: 'A valid email address is required' };
  }
  if (record.cnic !== undefined && typeof record.cnic !== 'string') {
    return { error: 'cnic must be a string' };
  }
  if (cnic.length > 30) {
    return { error: 'cnic cannot exceed 30 characters' };
  }
  if (city.length < 2 || city.length > 100) {
    return { error: 'city is required and must be between 2 and 100 characters' };
  }

  // Step 2 — Documents
  const profilePhoto =
    typeof record.profilePhoto === 'string' ? record.profilePhoto.trim() : '';
  if (record.profilePhoto !== undefined && typeof record.profilePhoto !== 'string') {
    return { error: 'profilePhoto must be a string' };
  }
  if (profilePhoto) {
    const isDataImage = /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(profilePhoto);
    const isHttpUrl = /^https?:\/\//i.test(profilePhoto);
    if (!isDataImage && !isHttpUrl) {
      return { error: 'profilePhoto must be a PNG, JPG, WEBP, or GIF image' };
    }
    if (isDataImage && profilePhoto.length > 3 * 1024 * 1024) {
      return { error: 'profilePhoto must be smaller than 2 MB' };
    }
  }

  const identityOrEducationDocument =
    typeof record.identityOrEducationDocument === 'string'
      ? record.identityOrEducationDocument.trim()
      : '';
  if (
    record.identityOrEducationDocument !== undefined &&
    typeof record.identityOrEducationDocument !== 'string'
  ) {
    return { error: 'identityOrEducationDocument must be a string' };
  }
  if (identityOrEducationDocument) {
    const isDataDoc =
      /^data:(image\/(png|jpe?g|webp|gif)|application\/pdf);base64,/i.test(
        identityOrEducationDocument
      );
    const isHttpUrl = /^https?:\/\//i.test(identityOrEducationDocument);
    if (!isDataDoc && !isHttpUrl) {
      return {
        error:
          'identityOrEducationDocument must be a PDF, PNG, JPG, WEBP, or GIF file (or http/https URL)',
      };
    }
    if (isDataDoc && identityOrEducationDocument.length > 7 * 1024 * 1024) {
      return { error: 'identityOrEducationDocument must be smaller than 5 MB' };
    }
  }

  // Step 3 — Education
  const educationLevel =
    typeof record.educationLevel === 'string' ? record.educationLevel.trim().toLowerCase() : '';
  if (!EDUCATION_LEVELS.includes(educationLevel as EducationLevel)) {
    return {
      error: `educationLevel is required and must be one of: ${EDUCATION_LEVELS.join(', ')}`,
    };
  }

  const institutionName =
    typeof record.institutionName === 'string' ? record.institutionName.trim() : '';
  if (institutionName.length < 2 || institutionName.length > 200) {
    return { error: 'institutionName is required and must be between 2 and 200 characters' };
  }

  const currentYear = new Date().getFullYear();
  const passingYearRaw = record.passingYear;
  const passingYear =
    typeof passingYearRaw === 'number'
      ? passingYearRaw
      : typeof passingYearRaw === 'string' && passingYearRaw.trim() !== ''
        ? Number(passingYearRaw)
        : NaN;
  if (
    !Number.isInteger(passingYear) ||
    passingYear < 1950 ||
    passingYear > currentYear + 2
  ) {
    return {
      error: `passingYear is required and must be an integer between 1950 and ${currentYear + 2}`,
    };
  }

  // Step 4 — Course Selection
  const courseId = typeof record.courseId === 'string' ? record.courseId.trim() : '';
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    return { error: 'A valid courseId is required' };
  }

  if (record.learningGoal !== undefined && typeof record.learningGoal !== 'string') {
    return { error: 'learningGoal must be a string' };
  }
  const learningGoal =
    typeof record.learningGoal === 'string' ? record.learningGoal.trim() : '';
  if (learningGoal.length > 1000) {
    return { error: 'learningGoal cannot exceed 1000 characters' };
  }

  // Step 5 — Account
  const password = typeof record.password === 'string' ? record.password : '';
  const confirmPassword =
    typeof record.confirmPassword === 'string' ? record.confirmPassword : '';
  const consent = record.consent === true;

  if (
    password.length < 8 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    return {
      error:
        'password must be at least 8 characters and include an uppercase letter, a lowercase letter, and a number',
    };
  }
  if (!confirmPassword || confirmPassword !== password) {
    return { error: 'confirmPassword is required and must match password' };
  }
  if (!consent) {
    return { error: 'consent must be accepted (true)' };
  }

  return {
    data: {
      fullName,
      mobile,
      email,
      cnic: cnic || undefined,
      city,
      profilePhoto: profilePhoto || undefined,
      identityOrEducationDocument: identityOrEducationDocument || undefined,
      educationLevel: educationLevel as EducationLevel,
      institutionName,
      passingYear,
      courseId,
      learningGoal: learningGoal || undefined,
      password,
      consent,
    },
  };
}

export function validateStatusUpdateBody(
  body: unknown
): { status?: AdmissionStatus; reviewNotes?: string; error?: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }
  const record = body as Record<string, unknown>;
  const status = typeof record.status === 'string' ? record.status.trim() : '';

  if (!ALLOWED_ADMISSION_STATUSES.includes(status as AdmissionStatus)) {
    return {
      error: `Invalid status. Allowed values: ${ALLOWED_ADMISSION_STATUSES.join(', ')}`,
    };
  }

  return {
    status: status as AdmissionStatus,
    reviewNotes:
      typeof record.reviewNotes === 'string' ? record.reviewNotes.trim() : undefined,
  };
}
