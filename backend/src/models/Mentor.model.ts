import mongoose, { Document, Schema } from 'mongoose';

export type MentorAvailability = 'available' | 'limited' | 'unavailable';

export interface IMentor extends Document {
  name: string;
  bio: string;
  expertise: string[];
  availability: MentorAvailability;
  photo?: string;
  createdAt: Date;
  updatedAt: Date;
}

const mentorSchema = new Schema<IMentor>(
  {
    name: {
      type: String,
      required: [true, 'Mentor name is required'],
      trim: true,
      maxlength: [100, 'Mentor name cannot exceed 100 characters'],
    },
    bio: {
      type: String,
      required: [true, 'Mentor bio is required'],
      trim: true,
    },
    expertise: {
      type: [String],
      required: [true, 'At least one expertise topic is required'],
      validate: {
        validator: (topics: string[]) => Array.isArray(topics) && topics.length > 0,
        message: 'Expertise must contain at least one topic',
      },
    },
    availability: {
      type: String,
      enum: ['available', 'limited', 'unavailable'],
      default: 'available',
    },
    photo: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export const Mentor = mongoose.model<IMentor>('Mentor', mentorSchema);
