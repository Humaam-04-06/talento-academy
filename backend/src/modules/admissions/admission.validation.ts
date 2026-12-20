import mongoose from 'mongoose';
import { AdmissionStatus } from '../../models/AdmissionApplication.model';

export const ALLOWED_ADMISSION_STATUSES: AdmissionStatus[] = [
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'MORE_INFO_REQUIRED',
];

export interface SubmitAdmissionInput {
  name: string;
  email: string;
  password: string;
  courseId: string;
  phone?: string;
  city?: string;
  education?: string;
  learningGoal: string;
  consent: boolean;
  profilePicture?: string;
}

export function validateSubmitAdmissionBody(
  body: unknown
): { data?: SubmitAdmissionInput; error?: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object' };
  }

  const record = body as Record<string, unknown>;
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const password = typeof record.password === 'string' ? record.password : '';
  const courseId = typeof record.courseId === 'string' ? record.courseId.trim() : '';
  const learningGoal =
    typeof record.learningGoal === 'string' ? record.learningGoal.trim() : '';
  const consent = record.consent === true;

  if (name.length < 2) {
    return { error: 'Full name is required and must be at least 2 characters' };
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return { error: 'A valid email address is required' };
  }
  if (password.length < 6) {
    return { error: 'Password is required and must be at least 6 characters' };
  }
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    return { error: 'A valid courseId is required' };
  }
  if (learningGoal.length < 5) {
    return { error: 'Learning goal is required and must be at least 5 characters' };
  }
  if (!consent) {
    return { error: 'Student consent must be accepted' };
  }

  const profilePicture =
    typeof record.profilePicture === 'string' ? record.profilePicture.trim() : '';
  if (profilePicture) {
    const isDataImage = /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(profilePicture);
    const isHttpUrl = /^https?:\/\//i.test(profilePicture);
    if (!isDataImage && !isHttpUrl) {
      return { error: 'Profile picture must be a PNG, JPG, WEBP, or GIF image' };
    }
    if (isDataImage && profilePicture.length > 3 * 1024 * 1024) {
      return { error: 'Profile picture must be smaller than 2 MB' };
    }
  }

  return {
    data: {
      name,
      email,
      password,
      courseId,
      phone: typeof record.phone === 'string' ? record.phone.trim() : undefined,
      city: typeof record.city === 'string' ? record.city.trim() : undefined,
      education: typeof record.education === 'string' ? record.education.trim() : undefined,
      learningGoal,
      consent,
      profilePicture: profilePicture || undefined,
    },
  };
}

export function validateStatusUpdateBody(
  body: unknown
): { status?: AdmissionStatus; reviewNotes?: string; error?: string } {
  if (!body || typeof body !== 'object') {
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
