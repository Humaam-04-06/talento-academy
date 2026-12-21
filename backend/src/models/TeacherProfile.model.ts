import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ITeacherProfile extends Document {
  user: Types.ObjectId;
  bio?: string;
  expertise: string[];
  phone?: string;
  profilePhoto?: string;
  assignedCourses: Types.ObjectId[];
  availability: 'available' | 'limited' | 'unavailable';
  createdAt: Date;
  updatedAt: Date;
}

const teacherProfileSchema = new Schema<ITeacherProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    bio: { type: String, trim: true, maxlength: 2000, default: '' },
    expertise: { type: [String], default: [] },
    phone: { type: String, trim: true },
    profilePhoto: { type: String, trim: true, default: '' },
    assignedCourses: [{ type: Schema.Types.ObjectId, ref: 'Course' }],
    availability: {
      type: String,
      enum: ['available', 'limited', 'unavailable'],
      default: 'available',
    },
  },
  {
    timestamps: true,
  }
);

export const TeacherProfile = mongoose.model<ITeacherProfile>('TeacherProfile', teacherProfileSchema);
