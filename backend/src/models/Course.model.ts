import mongoose, { Document, Schema } from 'mongoose';

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';

export interface ICourse extends Document {
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  duration: string;
  outcomes: string[];
  prerequisites: string[];
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      maxlength: [150, 'Course title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Course category is required'],
      trim: true,
    },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      required: [true, 'Course level is required'],
      default: 'beginner',
    },
    duration: {
      type: String,
      required: [true, 'Course duration is required'],
      trim: true,
    },
    outcomes: {
      type: [String],
      default: [],
    },
    prerequisites: {
      type: [String],
      default: [],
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

export const Course = mongoose.model<ICourse>('Course', courseSchema);
