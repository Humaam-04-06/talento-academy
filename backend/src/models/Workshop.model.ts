import mongoose, { Document, Schema, Types } from 'mongoose';

export type WorkshopFormat = 'online' | 'in-person' | 'hybrid';
export type WorkshopStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';

export interface IWorkshop extends Document {
  title: string;
  description: string;
  schedule: {
    startDate: Date;
    endDate?: Date;
    timeSlot?: string;
    timezone?: string;
  };
  format: WorkshopFormat;
  mentor: Types.ObjectId;
  thumbnail?: string;
  isPublished: boolean;
  status: WorkshopStatus;
  createdAt: Date;
  updatedAt: Date;
}

const workshopSchema = new Schema<IWorkshop>(
  {
    title: {
      type: String,
      required: [true, 'Workshop title is required'],
      trim: true,
      maxlength: [150, 'Workshop title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Workshop description is required'],
      trim: true,
    },
    schedule: {
      startDate: {
        type: Date,
        required: [true, 'Workshop start date is required'],
      },
      endDate: {
        type: Date,
      },
      timeSlot: {
        type: String,
        trim: true,
      },
      timezone: {
        type: String,
        trim: true,
        default: 'UTC',
      },
    },
    format: {
      type: String,
      enum: ['online', 'in-person', 'hybrid'],
      required: [true, 'Workshop format is required'],
      default: 'online',
    },
    mentor: {
      type: Schema.Types.ObjectId,
      ref: 'Mentor',
      required: [true, 'Mentor reference is required'],
    },
    thumbnail: {
      type: String,
      trim: true,
      default: '',
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    status: { type: String, enum: ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'], default: 'DRAFT', index: true },
  },
  {
    timestamps: true,
  }
);

export const Workshop = mongoose.model<IWorkshop>('Workshop', workshopSchema);
