import mongoose, { Document, Schema } from 'mongoose';

export interface IFAQ extends Document {
  question: string;
  answer: string;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const faqSchema = new Schema<IFAQ>(
  {
    question: {
      type: String,
      required: [true, 'FAQ question is required'],
      trim: true,
    },
    answer: {
      type: String,
      required: [true, 'FAQ answer is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'FAQ category is required'],
      trim: true,
      default: 'General',
    },
  },
  {
    timestamps: true,
  }
);

export const FAQ = mongoose.model<IFAQ>('FAQ', faqSchema);
