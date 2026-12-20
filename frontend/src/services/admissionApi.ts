import { apiRequest, authHeaders } from '@/services/api';
import type { AdmissionFiles, AdmissionFormValues, AdmissionSubmissionResult } from '@/features/admissions/types';

export async function submitAdmissionApplication(
  values: AdmissionFormValues,
  files: AdmissionFiles
): Promise<AdmissionSubmissionResult> {
  const payload = new FormData();
  payload.append('fullName', values.fullName);
  payload.append('guardianName', values.guardianName);
  payload.append('dateOfBirth', values.dateOfBirth);
  payload.append('gender', values.gender);
  payload.append('countryCode', values.countryCode);
  payload.append('mobileNumber', values.mobileNumber);
  payload.append('email', values.email);
  payload.append('identityNumber', values.identityNumber);
  payload.append('currentAddress', JSON.stringify(values.currentAddress));
  payload.append(
    'permanentAddress',
    JSON.stringify(values.sameAsCurrent ? values.currentAddress : values.permanentAddress)
  );
  payload.append('emergencyName', values.emergencyName);
  payload.append('emergencyRelationship', values.emergencyRelationship);
  payload.append('emergencyPhone', values.emergencyPhone);
  payload.append('highestEducation', values.highestEducation);
  payload.append('institutionName', values.institutionName);
  payload.append('qualification', values.qualification);
  payload.append('boardUniversity', values.boardUniversity);
  payload.append('passingYear', values.passingYear);
  payload.append('marksGrade', values.marksGrade);
  payload.append('occupation', values.occupation);
  payload.append('priorKnowledge', values.priorKnowledge);
  payload.append('courseId', values.courseId);
  payload.append('learningGoals', values.learningGoals);
  payload.append('preferredMode', values.preferredMode);
  payload.append('password', values.password);
  payload.append('termsAccepted', String(values.termsAccepted));
  payload.append('privacyAccepted', String(values.privacyAccepted));
  payload.append('marketingConsent', String(values.marketingConsent));
  payload.append('declarationAccepted', String(values.declarationAccepted));

  if (files.photograph) payload.append('photograph', files.photograph);
  if (files.identityDocument) payload.append('identityDocument', files.identityDocument);
  if (files.transcript) payload.append('transcript', files.transcript);
  if (files.previousCertificate) payload.append('previousCertificate', files.previousCertificate);
  if (files.supportingDocument) payload.append('supportingDocument', files.supportingDocument);

  return apiRequest<AdmissionSubmissionResult>('/api/admissions', {
    method: 'POST',
    body: payload,
  });
}

export async function fetchMyAdmission(token?: string | null) {
  return apiRequest<AdmissionSubmissionResult>('/api/admissions/me', {
    headers: authHeaders(token),
  });
}
