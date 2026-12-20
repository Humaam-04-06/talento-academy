import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ICourseTeacherAssignment extends Document {
  course: Types.ObjectId;
  teacher: Types.ObjectId;
  batch?: Types.ObjectId;
  assignedBy?: Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseTeacherAssignmentSchema = new Schema<ICourseTeacherAssignment>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    teacher: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    batch: {
      type: Schema.Types.ObjectId,
      ref: 'Batch',
      default: null,
    },
    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

courseTeacherAssignmentSchema.index({ course: 1, teacher: 1, batch: 1 }, { unique: true });

export const CourseTeacherAssignment = mongoose.model<ICourseTeacherAssignment>(
  'CourseTeacherAssignment',
  courseTeacherAssignmentSchema
);
