import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAcademySettings extends Document {
  key: string;
  admissionsOpen: boolean;
  publicFaqWidgetEnabled: boolean;
  publicFaqContext: string;
  faqChatPrompt: string;
  courseAdvisorPrompt: string;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const academySettingsSchema = new Schema<IAcademySettings>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
      trim: true,
    },
    admissionsOpen: {
      type: Boolean,
      default: true,
    },
    publicFaqWidgetEnabled: {
      type: Boolean,
      default: true,
    },
    publicFaqContext: {
      type: String,
      trim: true,
      default: '',
    },
    faqChatPrompt: {
      type: String,
      trim: true,
      default: '',
    },
    courseAdvisorPrompt: {
      type: String,
      trim: true,
      default: '',
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

export const AcademySettings = mongoose.model<IAcademySettings>(
  'AcademySettings',
  academySettingsSchema
);
