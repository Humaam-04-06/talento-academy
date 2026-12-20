import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ILesson extends Document {
  course: Types.ObjectId;
  module: Types.ObjectId;
  title: string;
  content?: string;
  durationMinutes?: number;
  sortOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const lessonSchema = new Schema<ILesson>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    module: {
      type: Schema.Types.ObjectId,
      ref: 'CourseModule',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      maxlength: 150,
    },
    content: {
      type: String,
      trim: true,
      default: '',
    },
    durationMinutes: {
      type: Number,
      min: 0,
      default: 0,
    },
    sortOrder: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

lessonSchema.index({ module: 1, sortOrder: 1 });

export const Lesson = mongoose.model<ILesson>('Lesson', lessonSchema);
