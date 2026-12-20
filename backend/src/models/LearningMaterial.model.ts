import mongoose, { Document, Schema, Types } from 'mongoose';

export type MaterialType = 'PDF' | 'VIDEO' | 'LINK' | 'DOCUMENT' | 'SLIDES' | 'OTHER';

export interface ILearningMaterial extends Document {
  course: Types.ObjectId;
  module: Types.ObjectId;
  lesson: Types.ObjectId;
  title: string;
  type: MaterialType;
  url: string;
  fileKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const learningMaterialSchema = new Schema<ILearningMaterial>(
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
    lesson: {
      type: Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Material title is required'],
      trim: true,
      maxlength: 150,
    },
    type: {
      type: String,
      enum: ['PDF', 'VIDEO', 'LINK', 'DOCUMENT', 'SLIDES', 'OTHER'],
      required: true,
      default: 'LINK',
    },
    url: {
      type: String,
      required: [true, 'Material URL or file reference is required'],
      trim: true,
    },
    fileKey: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export const LearningMaterial = mongoose.model<ILearningMaterial>(
  'LearningMaterial',
  learningMaterialSchema
);
