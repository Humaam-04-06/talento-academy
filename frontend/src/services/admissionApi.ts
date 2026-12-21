import { apiRequest, authHeaders } from '@/services/api';
import type {
  AdmissionFiles,
  AdmissionFormValues,
  AdmissionStatus,
  AdmissionSubmissionResult,
} from '@/features/admissions/types';

export interface AdminAdmissionRecord {
  _id?: string;
  id?: string;
  applicationId: string;
  status: AdmissionStatus;
  reviewNotes?: string;
  createdAt?: string;
  course?: { _id?: string; title?: string } | string;
  user?: { _id?: string; name?: string; email?: string } | string;
  applicantSnapshot?: {
    fullName?: string;
    email?: string;
    mobile?: string;
    city?: string;
    educationLevel?: string;
    institutionName?: string;
  };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Unable to read the selected file'));
    reader.readAsDataURL(file);
  });
}

export async function submitAdmissionApplication(
  values: AdmissionFormValues,
  files: AdmissionFiles
): Promise<AdmissionSubmissionResult> {
  const payload: Record<string, unknown> = {
    fullName: values.fullName.trim(),
    mobile: values.mobile.trim(),
    email: values.email.trim(),
    city: values.city.trim(),
    educationLevel: values.educationLevel,
    institutionName: values.institutionName.trim(),
    passingYear: Number(values.passingYear),
    courseId: values.courseId,
    password: values.password,
    confirmPassword: values.confirmPassword,
    consent: values.consent,
  };

  if (values.cnic.trim()) payload.cnic = values.cnic.trim();
  if (values.learningGoal.trim()) payload.learningGoal = values.learningGoal.trim();
  if (files.profilePhoto) payload.profilePhoto = await fileToDataUrl(files.profilePhoto);
  if (files.identityOrEducationDocument) {
    payload.identityOrEducationDocument = await fileToDataUrl(files.identityOrEducationDocument);
  }

  const result = await apiRequest<AdmissionSubmissionResult>('/api/admissions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return {
    ...result,
    submittedAt: result.submittedAt ?? result.createdAt,
  };
}

export async function fetchMyAdmissions(token?: string | null) {
  return apiRequest<AdminAdmissionRecord[]>('/api/admissions/me', {
    headers: authHeaders(token),
  });
}

export async function fetchMyAdmission(token?: string | null) {
  const applications = await fetchMyAdmissions(token);
  const latest = applications[0];
  if (!latest) {
    return null;
  }
  return {
    applicationId: latest.applicationId,
    status: latest.status,
    submittedAt: latest.createdAt,
    course: latest.course,
  };
}

export async function fetchAdminAdmissions(token?: string | null, status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<AdminAdmissionRecord[]>(`/api/admissions${query}`, {
    headers: authHeaders(token),
  });
}

export async function updateAdmissionStatus(
  id: string,
  payload: { status: AdmissionStatus; reviewNotes?: string },
  token?: string | null
) {
  return apiRequest<AdminAdmissionRecord>(`/api/admissions/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}
