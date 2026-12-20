import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IStudentProfile extends Document {
  user: Types.ObjectId;
  phone?: string;
  city?: string;
  education?: string;
  bio?: string;
  learningGoals?: string;
  profilePicture?: string;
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
    phone: { type: String, trim: true },
    city: { type: String, trim: true },
    education: { type: String, trim: true },
    bio: { type: String, trim: true, maxlength: 1000 },
    learningGoals: { type: String, trim: true, maxlength: 1000 },
    profilePicture: { type: String, trim: true, default: '' },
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
