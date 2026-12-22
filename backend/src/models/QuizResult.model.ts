import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IQuizResult extends Document {
  attempt: Types.ObjectId;
  quiz: Types.ObjectId;
  student: Types.ObjectId;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  gradedBy?: Types.ObjectId;
  feedback?: string;
  gradedAt: Date;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const quizResultSchema = new Schema<IQuizResult>(
  {
    attempt: {
      type: Schema.Types.ObjectId,
      ref: 'QuizAttempt',
      required: true,
      unique: true,
      index: true,
    },
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    score: { type: Number, required: true, min: 0 },
    totalPoints: { type: Number, required: true, min: 0 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    passed: { type: Boolean, required: true, default: false },
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    feedback: { type: String, trim: true, default: '' },
    gradedAt: { type: Date, default: Date.now },
    isPublished: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
  }
);

export const QuizResult = mongoose.model<IQuizResult>('QuizResult', quizResultSchema);
