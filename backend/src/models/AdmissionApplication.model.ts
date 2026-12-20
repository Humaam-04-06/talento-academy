import mongoose, { Document, Schema, Types } from 'mongoose';

export type AdmissionStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'MORE_INFO_REQUIRED';

export interface IAdmissionApplicantSnapshot {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  education?: string;
  learningGoal: string;
  profilePicture?: string;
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
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, trim: true },
      city: { type: String, trim: true },
      education: { type: String, trim: true },
      learningGoal: { type: String, required: true, trim: true },
      profilePicture: { type: String, trim: true, default: '' },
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
