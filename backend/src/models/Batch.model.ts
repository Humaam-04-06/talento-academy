import mongoose, { Document, Schema, Types } from 'mongoose';

export type BatchStatus =
  | 'UNDER_REGISTRATION'
  | 'STARTED'
  | 'ENDED'
  | 'UPCOMING'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED';

export interface IBatch extends Document {
  course: Types.ObjectId;
  name: string;
  teachers: Types.ObjectId[];
  schedule: {
    startDate?: Date;
    endDate?: Date;
    days?: string[];
    timeSlot?: string;
    timezone?: string;
  };
  enrolledStudents: Types.ObjectId[];
  capacity?: number;
  status: BatchStatus;
  createdAt: Date;
  updatedAt: Date;
}

const batchSchema = new Schema<IBatch>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Batch name is required'],
      trim: true,
      maxlength: 120,
    },
    teachers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    schedule: {
      startDate: { type: Date },
      endDate: { type: Date },
      days: { type: [String], default: [] },
      timeSlot: { type: String, trim: true },
      timezone: { type: String, trim: true, default: 'UTC' },
    },
    enrolledStudents: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    capacity: { type: Number, min: 1 },
    status: {
      type: String,
      enum: ['UNDER_REGISTRATION', 'STARTED', 'ENDED', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED'],
      default: 'UNDER_REGISTRATION',
    },
  },
  {
    timestamps: true,
  }
);

batchSchema.index({ course: 1, name: 1 }, { unique: true });

export const Batch = mongoose.model<IBatch>('Batch', batchSchema);
