import mongoose, { Document, Schema, Types } from 'mongoose';

export type QuizQuestionType = 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';

export interface IQuizQuestion extends Document {
  quiz: Types.ObjectId;
  prompt: string;
  type: QuizQuestionType;
  options: string[];
  correctAnswer: string;
  points: number;
  version: number;
  source: 'MANUAL' | 'AI_GENERATED';
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const quizQuestionSchema = new Schema<IQuizQuestion>(
  {
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    prompt: { type: String, required: true, trim: true },
    type: { type: String, enum: ['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER'], default: 'MCQ' },
    options: { type: [String], default: [] },
    correctAnswer: { type: String, required: true, trim: true },
    points: { type: Number, required: true, min: 1, default: 1 },
    version: { type: Number, required: true, min: 1, default: 1 },
    source: { type: String, enum: ['MANUAL', 'AI_GENERATED'], default: 'MANUAL' },
    sortOrder: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
  }
);

quizQuestionSchema.index({ quiz: 1, sortOrder: 1 });

export const QuizQuestion = mongoose.model<IQuizQuestion>('QuizQuestion', quizQuestionSchema);
