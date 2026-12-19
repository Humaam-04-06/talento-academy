import mongoose, { Document, Schema, Types } from 'mongoose';

export type InquiryStatus = 'New' | 'Contacted' | 'Resolved';

export interface IInquiry extends Document {
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  course?: Types.ObjectId;
  workshop?: Types.ObjectId;
  learningGoal: string;
  consent: boolean;
  status: InquiryStatus;
  profilePicture?: string;
  createdAt: Date;
  updatedAt: Date;
}

const inquirySchema = new Schema<IInquiry>(
  {
    studentName: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      maxlength: [100, 'Student name cannot exceed 100 characters'],
    },
    studentEmail: {
      type: String,
      required: [true, 'Student email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    studentPhone: {
      type: String,
      trim: true,
    },
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
    },
    workshop: {
      type: Schema.Types.ObjectId,
      ref: 'Workshop',
    },
    learningGoal: {
      type: String,
      required: [true, 'Learning goal is required'],
      trim: true,
      maxlength: [1000, 'Learning goal cannot exceed 1000 characters'],
    },
    consent: {
      type: Boolean,
      required: [true, 'Consent is required'],
      validate: {
        validator: (value: boolean) => value === true,
        message: 'Student consent must be accepted',
      },
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Resolved'],
      default: 'New',
    },
    profilePicture: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Inquiry = mongoose.model<IInquiry>('Inquiry', inquirySchema);
