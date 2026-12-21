import mongoose, { Document, Schema, Types } from 'mongoose';

export type SubmissionStatus = 'SUBMITTED' | 'GRADED' | 'RETURNED';

export interface IAssignmentSubmission extends Document {
  assignment: Types.ObjectId;
  student: Types.ObjectId;
  content: string;
  fileUrl?: string;
  status: SubmissionStatus;
  score?: number;
  feedback?: string;
  gradedBy?: Types.ObjectId;
  gradedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const assignmentSubmissionSchema = new Schema<IAssignmentSubmission>(
  {
    assignment: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true, trim: true },
    fileUrl: { type: String, trim: true },
    status: {
      type: String,
      enum: ['SUBMITTED', 'GRADED', 'RETURNED'],
      default: 'SUBMITTED',
    },
    score: { type: Number, min: 0, max: 100 },
    feedback: { type: String, trim: true, maxlength: 2000 },
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    gradedAt: { type: Date },
  },
  { timestamps: true }
);

assignmentSubmissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

export const AssignmentSubmission = mongoose.model<IAssignmentSubmission>(
  'AssignmentSubmission',
  assignmentSubmissionSchema
);
