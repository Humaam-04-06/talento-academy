import mongoose, { Document, Schema, Types } from 'mongoose';

export type AssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';

export interface IAssignment extends Document {
  course: Types.ObjectId;
  batch?: Types.ObjectId;
  teacher: Types.ObjectId;
  title: string;
  instructions: string;
  dueAt?: Date;
  status: AssignmentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const assignmentSchema = new Schema<IAssignment>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    batch: { type: Schema.Types.ObjectId, ref: 'Batch' },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    instructions: { type: String, required: true, trim: true },
    dueAt: { type: Date },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'CLOSED'],
      default: 'PUBLISHED',
    },
  },
  { timestamps: true }
);

export const Assignment = mongoose.model<IAssignment>('Assignment', assignmentSchema);
