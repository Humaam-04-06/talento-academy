export type AdmissionStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'MORE_INFO_REQUIRED';

export interface AddressFields {
  house: string;
  street: string;
  area: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface AdmissionFormValues {
  fullName: string;
  guardianName: string;
  dateOfBirth: string;
  gender: string;
  countryCode: string;
  mobileNumber: string;
  email: string;
  identityNumber: string;
  currentAddress: AddressFields;
  sameAsCurrent: boolean;
  permanentAddress: AddressFields;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  highestEducation: string;
  institutionName: string;
  qualification: string;
  boardUniversity: string;
  passingYear: string;
  marksGrade: string;
  occupation: string;
  priorKnowledge: string;
  courseId: string;
  learningGoals: string;
  preferredMode: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
  privacyAccepted: boolean;
  marketingConsent: boolean;
  declarationAccepted: boolean;
}

export interface AdmissionFiles {
  photograph: File | null;
  identityDocument: File | null;
  transcript: File | null;
  previousCertificate: File | null;
  supportingDocument: File | null;
}

export interface AdmissionSubmissionResult {
  applicationId: string;
  status: AdmissionStatus;
  submittedAt: string;
  courseId?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: 'student' | 'teacher' | 'admin';
    createdAt: string;
  };
  token?: string;
}

export const emptyAddress = (): AddressFields => ({
  house: '',
  street: '',
  area: '',
  city: '',
  province: '',
  postalCode: '',
});

export const emptyAdmissionValues = (): AdmissionFormValues => ({
  fullName: '',
  guardianName: '',
  dateOfBirth: '',
  gender: '',
  countryCode: '+92',
  mobileNumber: '',
  email: '',
  identityNumber: '',
  currentAddress: emptyAddress(),
  sameAsCurrent: true,
  permanentAddress: emptyAddress(),
  emergencyName: '',
  emergencyRelationship: '',
  emergencyPhone: '',
  highestEducation: '',
  institutionName: '',
  qualification: '',
  boardUniversity: '',
  passingYear: '',
  marksGrade: '',
  occupation: '',
  priorKnowledge: '',
  courseId: '',
  learningGoals: '',
  preferredMode: '',
  password: '',
  confirmPassword: '',
  termsAccepted: false,
  privacyAccepted: false,
  marketingConsent: false,
  declarationAccepted: false,
});

export const emptyAdmissionFiles = (): AdmissionFiles => ({
  photograph: null,
  identityDocument: null,
  transcript: null,
  previousCertificate: null,
  supportingDocument: null,
});
