import mongoose, { Document, Schema, Types } from 'mongoose';
import { EducationLevel } from './AdmissionApplication.model';

export interface IStudentProfile extends Document {
  user: Types.ObjectId;
  mobile?: string;
  cnic?: string;
  city?: string;
  profilePhoto?: string;
  identityOrEducationDocument?: string;
  educationLevel?: EducationLevel;
  institutionName?: string;
  passingYear?: number;
  bio?: string;
  learningGoal?: string;
  enrollmentStatus: 'APPLICANT' | 'ENROLLED' | 'ALUMNI' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

const studentProfileSchema = new Schema<IStudentProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    mobile: { type: String, trim: true },
    cnic: { type: String, trim: true },
    city: { type: String, trim: true },
    profilePhoto: { type: String, trim: true, default: '' },
    identityOrEducationDocument: { type: String, trim: true, default: '' },
    educationLevel: {
      type: String,
      enum: ['matric', 'intermediate', 'bachelors', 'masters', 'other'],
    },
    institutionName: { type: String, trim: true },
    passingYear: { type: Number },
    bio: { type: String, trim: true, maxlength: 1000 },
    learningGoal: { type: String, trim: true, maxlength: 1000 },
    enrollmentStatus: {
      type: String,
      enum: ['APPLICANT', 'ENROLLED', 'ALUMNI', 'INACTIVE'],
      default: 'APPLICANT',
    },
  },
  {
    timestamps: true,
  }
);

export const StudentProfile = mongoose.model<IStudentProfile>('StudentProfile', studentProfileSchema);
