import mongoose from 'mongoose';
import { Batch, BatchStatus } from '../../models/Batch.model';
import { Course } from '../../models/Course.model';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { TeacherProfile } from '../../models/TeacherProfile.model';
import { User } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';
import { deriveBatchStatus, parseCalendarDate, refreshCourseAdmission, syncAcademyLifecycle } from '../../utils/academyLifecycle';

const ALLOWED_BATCH_STATUSES: BatchStatus[] = [
  'UPCOMING',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
  'UNDER_REGISTRATION',
  'STARTED',
  'ENDED',
];

function ensureValidId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

const COURSE_POPULATE = 'title category status isPublished admissionOpen admissionDeadline duration level';

export async function listBatches(filter: { courseId?: string; status?: string } = {}) {
  await syncAcademyLifecycle();
  const query: Record<string, unknown> = {};
  if (filter.courseId) {
    ensureValidId(filter.courseId, 'course');
    query.course = filter.courseId;
  }
  if (filter.status) {
    query.status = filter.status;
  }

  return Batch.find(query)
    .populate('course', COURSE_POPULATE)
    .populate('teachers', 'name email status')
    .populate('enrolledStudents', 'name email status')
    .sort({ createdAt: -1 });
}

export async function getBatchById(batchId: string) {
  ensureValidId(batchId, 'batch');
  const batch = await Batch.findById(batchId)
    .populate('course', COURSE_POPULATE)
    .populate('teachers', 'name email status')
    .populate('enrolledStudents', 'name email status');
  if (!batch) {
    throw new AppError('Batch not found', 404, 'BATCH_NOT_FOUND');
  }
  return batch;
}

export async function createBatch(
  input: {
    courseId: string;
    name: string;
    teacherIds?: string[];
    schedule?: {
      startDate?: string | Date;
      endDate?: string | Date;
      days?: string[];
      timeSlot?: string;
      timezone?: string;
    };
    capacity?: number;
    status?: BatchStatus;
  },
  adminUserId: string
) {
  ensureValidId(input.courseId, 'course');
  const course = await Course.findById(input.courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  const teacherObjectIds: mongoose.Types.ObjectId[] = [];
  if (Array.isArray(input.teacherIds) && input.teacherIds.length > 0) {
    for (const tid of input.teacherIds) {
      ensureValidId(tid, 'teacher');
      const teacher = await User.findOne({ _id: tid, role: 'teacher' });
      if (!teacher) {
        throw new AppError(`Teacher not found: ${tid}`, 404, 'TEACHER_NOT_FOUND');
      }
      teacherObjectIds.push(teacher._id);
    }
  }

  const startDate = parseCalendarDate(input.schedule?.startDate);
  const endDate = parseCalendarDate(input.schedule?.endDate);
  if (input.schedule?.startDate && !startDate) {
    throw new AppError('Start date is invalid', 400, 'VALIDATION_ERROR');
  }
  if (input.schedule?.endDate && !endDate) {
    throw new AppError('End date is invalid', 400, 'VALIDATION_ERROR');
  }
  if (startDate && endDate && endDate.getTime() < startDate.getTime()) {
    throw new AppError('End date must be on or after the start date', 400, 'VALIDATION_ERROR');
  }

  const status: BatchStatus =
    input.status && ALLOWED_BATCH_STATUSES.includes(input.status)
      ? input.status
      : deriveBatchStatus(startDate, endDate);

  const batch = await Batch.create({
    course: course._id,
    name: input.name.trim(),
    teachers: teacherObjectIds,
    schedule: {
      startDate,
      endDate,
      days: Array.isArray(input.schedule?.days) ? input.schedule.days : [],
      timeSlot: input.schedule?.timeSlot?.trim(),
      timezone: input.schedule?.timezone?.trim() || 'UTC',
    },
    capacity: input.capacity,
    status,
  });

  // Ensure CourseTeacherAssignment records exist for assigned teachers
  for (const tid of teacherObjectIds) {
    await CourseTeacherAssignment.findOneAndUpdate(
      { course: course._id, teacher: tid, batch: batch._id },
      { $set: { isActive: true, assignedBy: adminUserId } },
      { upsert: true, returnDocument: 'after' }
    );
    await TeacherProfile.updateOne(
      { user: tid },
      { $addToSet: { assignedCourses: course._id } }
    );
  }

  await refreshCourseAdmission(String(course._id));
  return getBatchById(batch._id.toString());
}

export async function updateBatch(
  batchId: string,
  updates: {
    name?: string;
    teacherIds?: string[];
    schedule?: {
      startDate?: string | Date;
      endDate?: string | Date;
      days?: string[];
      timeSlot?: string;
      timezone?: string;
    };
    capacity?: number;
    status?: BatchStatus;
  },
  adminUserId: string
) {
  ensureValidId(batchId, 'batch');
  const batch = await Batch.findById(batchId);
  if (!batch) {
    throw new AppError('Batch not found', 404, 'BATCH_NOT_FOUND');
  }

  if (typeof updates.name === 'string' && updates.name.trim()) {
    batch.name = updates.name.trim();
  }
  if (typeof updates.capacity === 'number' && updates.capacity >= 1) {
    batch.capacity = updates.capacity;
  }
  if (updates.status) {
    if (!ALLOWED_BATCH_STATUSES.includes(updates.status)) {
      throw new AppError(
        `Invalid batch status. Allowed: ${ALLOWED_BATCH_STATUSES.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }
    batch.status = updates.status;
  }
  if (updates.schedule && typeof updates.schedule === 'object') {
    const nextStart = updates.schedule.startDate
      ? parseCalendarDate(updates.schedule.startDate)
      : batch.schedule?.startDate;
    const nextEnd = updates.schedule.endDate
      ? parseCalendarDate(updates.schedule.endDate)
      : batch.schedule?.endDate;
    if (updates.schedule.startDate && !nextStart) {
      throw new AppError('Start date is invalid', 400, 'VALIDATION_ERROR');
    }
    if (updates.schedule.endDate && !nextEnd) {
      throw new AppError('End date is invalid', 400, 'VALIDATION_ERROR');
    }
    if (nextStart && nextEnd && nextEnd.getTime() < nextStart.getTime()) {
      throw new AppError('End date must be on or after the start date', 400, 'VALIDATION_ERROR');
    }
    batch.schedule = {
      startDate: nextStart,
      endDate: nextEnd,
      days: Array.isArray(updates.schedule.days)
        ? updates.schedule.days
        : batch.schedule?.days ?? [],
      timeSlot:
        updates.schedule.timeSlot !== undefined
          ? updates.schedule.timeSlot.trim()
          : batch.schedule?.timeSlot,
      timezone:
        updates.schedule.timezone !== undefined
          ? updates.schedule.timezone.trim()
          : batch.schedule?.timezone ?? 'UTC',
    };
    if (!updates.status) {
      batch.status = deriveBatchStatus(batch.schedule.startDate, batch.schedule.endDate, batch.status);
    }
  }
  if (Array.isArray(updates.teacherIds)) {
    const validTeachers: mongoose.Types.ObjectId[] = [];
    for (const tid of updates.teacherIds) {
      ensureValidId(tid, 'teacher');
      const teacher = await User.findOne({ _id: tid, role: 'teacher' });
      if (!teacher) {
        throw new AppError(`Teacher not found: ${tid}`, 404, 'TEACHER_NOT_FOUND');
      }
      validTeachers.push(teacher._id);
      await CourseTeacherAssignment.findOneAndUpdate(
        { course: batch.course, teacher: teacher._id, batch: batch._id },
        { $set: { isActive: true, assignedBy: adminUserId } },
        { upsert: true, returnDocument: 'after' }
      );
      await TeacherProfile.updateOne(
        { user: teacher._id },
        { $addToSet: { assignedCourses: batch.course } }
      );
    }
    batch.teachers = validTeachers;
  }

  await batch.save();
  await refreshCourseAdmission(String(batch.course));
  return getBatchById(batchId);
}
