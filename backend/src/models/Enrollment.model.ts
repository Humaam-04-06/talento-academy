import mongoose, { Document, Schema, Types } from 'mongoose';

export type EnrollmentStatus = 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'SUSPENDED';

export interface IEnrollment extends Document {
  student: Types.ObjectId;
  course: Types.ObjectId;
  batch?: Types.ObjectId;
  application?: Types.ObjectId;
  status: EnrollmentStatus;
  activatedBy?: Types.ObjectId;
  activatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const enrollmentSchema = new Schema<IEnrollment>(
  {
    student: {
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
    batch: {
      type: Schema.Types.ObjectId,
      ref: 'Batch',
    },
    application: {
      type: Schema.Types.ObjectId,
      ref: 'AdmissionApplication',
    },
    status: {
      type: String,
      enum: ['PENDING', 'ACTIVE', 'COMPLETED', 'DROPPED', 'SUSPENDED'],
      default: 'PENDING',
      index: true,
    },
    activatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    activatedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

export const Enrollment = mongoose.model<IEnrollment>('Enrollment', enrollmentSchema);
