import mongoose, { Document, Schema, Types } from 'mongoose';

export type TeacherInvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

export interface ITeacherInvitation extends Document {
  user: Types.ObjectId;
  email: string;
  invitedBy: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  status: TeacherInvitationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const teacherInvitationSchema = new Schema<ITeacherInvitation>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    usedAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED'],
      default: 'PENDING',
    },
  },
  {
    timestamps: true,
  }
);

export const TeacherInvitation = mongoose.model<ITeacherInvitation>(
  'TeacherInvitation',
  teacherInvitationSchema
);
