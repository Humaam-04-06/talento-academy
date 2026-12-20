import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ICourseModule extends Document {
  course: Types.ObjectId;
  title: string;
  description?: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseModuleSchema = new Schema<ICourseModule>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Module title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      default: '',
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

courseModuleSchema.index({ course: 1, sortOrder: 1 });

export const CourseModule = mongoose.model<ICourseModule>('CourseModule', courseModuleSchema);
