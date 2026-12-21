export type AdmissionStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'MORE_INFO_REQUIRED';

export type EducationLevel = 'matric' | 'intermediate' | 'bachelors' | 'masters' | 'other';

export interface AdmissionFormValues {
  fullName: string;
  mobile: string;
  email: string;
  cnic: string;
  city: string;
  educationLevel: EducationLevel | '';
  institutionName: string;
  passingYear: string;
  courseId: string;
  learningGoal: string;
  password: string;
  confirmPassword: string;
  consent: boolean;
}

export interface AdmissionFiles {
  profilePhoto: File | null;
  identityOrEducationDocument: File | null;
}

export interface AdmissionSubmissionResult {
  id?: string;
  applicationId: string;
  status: AdmissionStatus;
  submittedAt?: string;
  createdAt?: string;
  courseId?: string;
  course?: { _id?: string; title?: string } | string;
}

export const emptyAdmissionValues = (): AdmissionFormValues => ({
  fullName: '',
  mobile: '',
  email: '',
  cnic: '',
  city: '',
  educationLevel: '',
  institutionName: '',
  passingYear: '',
  courseId: '',
  learningGoal: '',
  password: '',
  confirmPassword: '',
  consent: false,
});

export const emptyAdmissionFiles = (): AdmissionFiles => ({
  profilePhoto: null,
  identityOrEducationDocument: null,
});
