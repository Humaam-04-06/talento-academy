import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IQuizQuestionSnapshot {
  questionId: Types.ObjectId;
  version: number;
  prompt: string;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  options: string[];
  correctAnswer: string;
  points: number;
}

export interface IQuizAttemptAnswer {
  questionId: Types.ObjectId;
  answer: string;
}

export interface IQuizAttempt extends Document {
  quiz: Types.ObjectId;
  student: Types.ObjectId;
  attemptNumber: number;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' | 'CANCELLED';
  warningCount: number;
  questionSnapshots: IQuizQuestionSnapshot[];
  answers: IQuizAttemptAnswer[];
  startedAt: Date;
  submittedAt?: Date;
  expiresAt?: Date;
  autoSubmittedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const quizAttemptSchema = new Schema<IQuizAttempt>(
  {
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    attemptNumber: { type: Number, required: true, min: 1, default: 1 },
    status: {
      type: String,
      enum: ['IN_PROGRESS', 'SUBMITTED', 'GRADED', 'CANCELLED'],
      default: 'IN_PROGRESS',
    },
    warningCount: { type: Number, min: 0, max: 3, default: 0 },
    questionSnapshots: [
      {
        questionId: { type: Schema.Types.ObjectId, ref: 'QuizQuestion', required: true },
        version: { type: Number, required: true },
        prompt: { type: String, required: true },
        type: { type: String, enum: ['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER'], required: true },
        options: { type: [String], default: [] },
        correctAnswer: { type: String, default: '' },
        points: { type: Number, required: true },
      },
    ],
    answers: [
      {
        questionId: { type: Schema.Types.ObjectId, ref: 'QuizQuestion', required: true },
        answer: { type: String, default: '' },
      },
    ],
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date },
    expiresAt: { type: Date },
    autoSubmittedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

quizAttemptSchema.index({ quiz: 1, student: 1, attemptNumber: 1 }, { unique: true });

export const QuizAttempt = mongoose.model<IQuizAttempt>('QuizAttempt', quizAttemptSchema);
