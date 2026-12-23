import mongoose from 'mongoose';
import { uploadProfilePicture } from '../../integrations/cloudinary.client';
import { Mentor } from '../../models/Mentor.model';
import { Workshop, WorkshopFormat } from '../../models/Workshop.model';
import { AppError } from '../../utils/apiResponse';

function ensureValidId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

async function resolveThumbnail(thumbnail?: string): Promise<string> {
  const value = thumbnail?.trim() ?? '';
  if (!value) {
    return '';
  }
  if (value.startsWith('data:image/')) {
    try {
      return await uploadProfilePicture(value, 'talento-academy/workshops');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to upload workshop thumbnail';
      throw new AppError(message, 502, 'WORKSHOP_THUMBNAIL_UPLOAD_FAILED');
    }
  }
  return value;
}

export async function listPublicWorkshops() {
  return Workshop.find({ isPublished: true, status: 'PUBLISHED' })
    .populate('mentor', 'name expertise availability photo')
    .sort({ 'schedule.startDate': 1, createdAt: -1 });
}

export async function listAllWorkshops() {
  return Workshop.find()
    .populate('mentor', 'name expertise availability photo')
    .sort({ createdAt: -1 });
}

export async function getWorkshopById(workshopId: string) {
  ensureValidId(workshopId, 'workshop');
  const workshop = await Workshop.findById(workshopId).populate(
    'mentor',
    'name expertise availability photo'
  );
  if (!workshop) {
    throw new AppError('Workshop not found', 404, 'WORKSHOP_NOT_FOUND');
  }
  return workshop;
}

export async function createWorkshop(input: {
  title: string;
  description: string;
  schedule: {
    startDate: string | Date;
    endDate?: string | Date;
    timeSlot?: string;
    timezone?: string;
  };
  format?: WorkshopFormat;
  mentor: string;
  thumbnail?: string;
  isPublished?: boolean;
}) {
  ensureValidId(input.mentor, 'mentor');
  const mentorDoc = await Mentor.findById(input.mentor);
  if (!mentorDoc) {
    throw new AppError('Mentor not found', 404, 'MENTOR_NOT_FOUND');
  }

  return Workshop.create({
    title: input.title.trim(),
    description: input.description.trim(),
    schedule: {
      startDate: new Date(input.schedule.startDate),
      endDate: input.schedule.endDate ? new Date(input.schedule.endDate) : undefined,
      timeSlot: input.schedule.timeSlot?.trim(),
      timezone: input.schedule.timezone?.trim() || 'UTC',
    },
    format: input.format ?? 'online',
    mentor: mentorDoc._id,
    thumbnail: await resolveThumbnail(input.thumbnail),
    isPublished: input.isPublished ?? false,
    status: input.isPublished ? 'PUBLISHED' : 'DRAFT',
  });
}

export async function updateWorkshop(workshopId: string, updates: Record<string, unknown>) {
  ensureValidId(workshopId, 'workshop');
  const nextUpdates = { ...updates };

  if (typeof nextUpdates.mentor === 'string') {
    ensureValidId(nextUpdates.mentor, 'mentor');
    const mentorDoc = await Mentor.findById(nextUpdates.mentor);
    if (!mentorDoc) {
      throw new AppError('Mentor not found', 404, 'MENTOR_NOT_FOUND');
    }
  }

  if (typeof nextUpdates.thumbnail === 'string') {
    nextUpdates.thumbnail = await resolveThumbnail(nextUpdates.thumbnail);
  }

  const workshop = await Workshop.findByIdAndUpdate(
    workshopId,
    { $set: nextUpdates },
    { returnDocument: 'after', runValidators: true }
  ).populate('mentor', 'name expertise availability photo');

  if (!workshop) {
    throw new AppError('Workshop not found', 404, 'WORKSHOP_NOT_FOUND');
  }
  return workshop;
}

export async function publishWorkshop(workshopId: string, isPublished = true) {
  return updateWorkshop(workshopId, { isPublished, status: isPublished ? 'PUBLISHED' : 'DRAFT' });
}

export async function closeWorkshop(workshopId: string) {
  return updateWorkshop(workshopId, { isPublished: false, status: 'CLOSED' });
}

export async function archiveWorkshop(workshopId: string) {
  return updateWorkshop(workshopId, { isPublished: false, status: 'ARCHIVED' });
}

export async function deleteWorkshop(workshopId: string) {
  ensureValidId(workshopId, 'workshop');
  const deleted = await Workshop.findByIdAndDelete(workshopId);
  if (!deleted) {
    throw new AppError('Workshop not found', 404, 'WORKSHOP_NOT_FOUND');
  }
  return { id: workshopId };
}
