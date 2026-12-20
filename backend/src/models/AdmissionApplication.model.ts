import mongoose, { Document, Schema, Types } from 'mongoose';

export type AdmissionStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'MORE_INFO_REQUIRED';

export type EducationLevel = 'matric' | 'intermediate' | 'bachelors' | 'masters' | 'other';

export interface IAdmissionApplicantSnapshot {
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
  learningGoal?: string;
  consent: boolean;
}

export interface IAdmissionApplication extends Document {
  applicationId: string;
  user: Types.ObjectId;
  course: Types.ObjectId;
  applicantSnapshot: IAdmissionApplicantSnapshot;
  status: AdmissionStatus;
  reviewNotes?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const admissionApplicationSchema = new Schema<IAdmissionApplication>(
  {
    applicationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    applicantSnapshot: {
      fullName: { type: String, required: true, trim: true },
      mobile: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      cnic: { type: String, trim: true },
      city: { type: String, required: true, trim: true },
      profilePhoto: { type: String, trim: true, default: '' },
      identityOrEducationDocument: { type: String, trim: true, default: '' },
      educationLevel: {
        type: String,
        enum: ['matric', 'intermediate', 'bachelors', 'masters', 'other'],
        required: true,
      },
      institutionName: { type: String, required: true, trim: true },
      passingYear: { type: Number, required: true },
      learningGoal: { type: String, trim: true, default: '' },
      consent: { type: Boolean, required: true },
    },
    status: {
      type: String,
      enum: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'MORE_INFO_REQUIRED'],
      default: 'PENDING_REVIEW',
      index: true,
    },
    reviewNotes: { type: String, trim: true, maxlength: 2000 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

export const AdmissionApplication = mongoose.model<IAdmissionApplication>(
  'AdmissionApplication',
  admissionApplicationSchema
);
