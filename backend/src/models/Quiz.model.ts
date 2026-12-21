import mongoose, { Document, Schema, Types } from 'mongoose';

export type QuizDifficulty = 'easy' | 'medium' | 'hard';
export type QuizSource = 'MANUAL' | 'AI_GENERATED';

export interface IQuiz extends Document {
  course: Types.ObjectId;
  module?: Types.ObjectId;
  batch?: Types.ObjectId;
  createdBy: Types.ObjectId;
  title: string;
  description?: string;
  timeLimitMinutes?: number;
  questionCount?: number;
  passingScorePercent: number;
  difficulty: QuizDifficulty;
  source: QuizSource;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const quizSchema = new Schema<IQuiz>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    module: { type: Schema.Types.ObjectId, ref: 'CourseModule', index: true },
    batch: { type: Schema.Types.ObjectId, ref: 'Batch' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, default: '' },
    timeLimitMinutes: { type: Number, min: 1 },
    questionCount: { type: Number, min: 1, max: 20 },
    passingScorePercent: { type: Number, min: 0, max: 100, default: 60 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    source: { type: String, enum: ['MANUAL', 'AI_GENERATED'], default: 'MANUAL' },
    isPublished: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const Quiz = mongoose.model<IQuiz>('Quiz', quizSchema);
