import mongoose from 'mongoose';
import { uploadProfilePicture } from '../../integrations/cloudinary.client';
import { IInquiry, Inquiry } from '../../models/Inquiry.model';
import { AppError } from '../../utils/apiResponse';

export interface CreateInquiryInput {
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  course?: string;
  workshop?: string;
  learningGoal: string;
  consent: boolean;
  profilePicture?: string;
}

export async function createInquiry(input: CreateInquiryInput): Promise<IInquiry> {
  if (input.course && !mongoose.Types.ObjectId.isValid(input.course)) {
    throw new AppError('Invalid course ID', 400, 'VALIDATION_ERROR');
  }
  if (input.workshop && !mongoose.Types.ObjectId.isValid(input.workshop)) {
    throw new AppError('Invalid workshop ID', 400, 'VALIDATION_ERROR');
  }

  let profilePictureUrl = '';
  if (input.profilePicture && input.profilePicture.trim()) {
    try {
      profilePictureUrl = await uploadProfilePicture(input.profilePicture.trim());
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload profile picture';
      throw new AppError(message, 502, 'MEDIA_UPLOAD_FAILED');
    }
  }

  const inquiry = await Inquiry.create({
    studentName: input.studentName.trim(),
    studentEmail: input.studentEmail.trim().toLowerCase(),
    studentPhone: input.studentPhone?.trim() || undefined,
    course: input.course || undefined,
    workshop: input.workshop || undefined,
    learningGoal: input.learningGoal.trim(),
    consent: input.consent,
    profilePicture: profilePictureUrl,
  });

  return inquiry;
}

export async function listInquiries(): Promise<IInquiry[]> {
  return Inquiry.find()
    .populate('course', 'title category level')
    .populate('workshop', 'title format schedule')
    .sort({ createdAt: -1 });
}
