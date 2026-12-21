import mongoose from 'mongoose';
import { AdmissionApplication } from '../../models/AdmissionApplication.model';
import { Batch } from '../../models/Batch.model';
import { Enrollment, EnrollmentStatus } from '../../models/Enrollment.model';
import { StudentProfile } from '../../models/StudentProfile.model';
import { User } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';

function ensureValidId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

export async function listEnrollments(filter: {
  batchId?: string;
  studentId?: string;
  courseId?: string;
  status?: string;
} = {}) {
  const query: Record<string, unknown> = {};
  if (filter.batchId) {
    ensureValidId(filter.batchId, 'batch');
    query.batch = filter.batchId;
  }
  if (filter.studentId) {
    ensureValidId(filter.studentId, 'student');
    query.student = filter.studentId;
  }
  if (filter.courseId) {
    ensureValidId(filter.courseId, 'course');
    query.course = filter.courseId;
  }
  if (filter.status) {
    query.status = filter.status;
  }

  return Enrollment.find(query)
    .populate('student', 'name email status')
    .populate('course', 'title category status')
    .populate('batch', 'name status schedule')
    .populate('application', 'applicationId status')
    .sort({ createdAt: -1 });
}

/**
 * Places an APPROVED student into a batch and activates their Enrollment (PENDING -> ACTIVE).
 * Separate step from approving an admission application.
 */
export async function placeStudentInBatch(input: {
  studentId: string;
  courseId: string;
  batchId: string;
  applicationId?: string;
  adminUserId: string;
}) {
  ensureValidId(input.studentId, 'student');
  ensureValidId(input.courseId, 'course');
  ensureValidId(input.batchId, 'batch');

  const student = await User.findOne({ _id: input.studentId, role: 'student' });
  if (!student) {
    throw new AppError('Student not found', 404, 'STUDENT_NOT_FOUND');
  }

  const batch = await Batch.findById(input.batchId);
  if (!batch || String(batch.course) !== input.courseId) {
    throw new AppError('Batch not found for the specified course', 404, 'BATCH_NOT_FOUND');
  }

  if (batch.capacity && batch.enrolledStudents.length >= batch.capacity) {
    const alreadyInBatch = batch.enrolledStudents.some((id) => String(id) === input.studentId);
    if (!alreadyInBatch) {
      throw new AppError('Batch has reached full capacity', 409, 'BATCH_FULL');
    }
  }

  // Verify the student has an APPROVED admission application for this course
  const applicationQuery: Record<string, unknown> = {
    user: student._id,
    course: batch.course,
    status: 'APPROVED',
  };
  if (input.applicationId) {
    if (mongoose.Types.ObjectId.isValid(input.applicationId)) {
      applicationQuery._id = input.applicationId;
    } else {
      applicationQuery.applicationId = input.applicationId;
    }
  }
  const approvedApp = await AdmissionApplication.findOne(applicationQuery);
  if (!approvedApp) {
    throw new AppError(
      'Student must have an APPROVED admission application for this course before batch placement',
      400,
      'ADMISSION_NOT_APPROVED'
    );
  }

  const enrollment = await Enrollment.findOneAndUpdate(
    { student: student._id, course: batch.course },
    {
      $set: {
        batch: batch._id,
        application: approvedApp._id,
        status: 'ACTIVE',
        activatedBy: input.adminUserId,
        activatedAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after' }
  )
    .populate('student', 'name email status')
    .populate('course', 'title category status')
    .populate('batch', 'name status schedule')
    .populate('application', 'applicationId status');

  await Batch.updateOne({ _id: batch._id }, { $addToSet: { enrolledStudents: student._id } });
  await StudentProfile.updateOne(
    { user: student._id },
    { $set: { enrollmentStatus: 'ENROLLED' } }
  );

  return enrollment;
}

export async function updateEnrollmentStatus(
  enrollmentId: string,
  updates: { status?: EnrollmentStatus; batchId?: string },
  adminUserId: string
) {
  ensureValidId(enrollmentId, 'enrollment');
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) {
    throw new AppError('Enrollment not found', 404, 'ENROLLMENT_NOT_FOUND');
  }

  if (updates.batchId) {
    ensureValidId(updates.batchId, 'batch');
    const batch = await Batch.findById(updates.batchId);
    if (!batch || String(batch.course) !== String(enrollment.course)) {
      throw new AppError('Batch not found for this enrollment course', 404, 'BATCH_NOT_FOUND');
    }
    enrollment.batch = batch._id;
    await Batch.updateOne(
      { _id: batch._id },
      { $addToSet: { enrolledStudents: enrollment.student } }
    );
  }

  if (updates.status) {
    const allowed: EnrollmentStatus[] = ['PENDING', 'ACTIVE', 'COMPLETED', 'DROPPED', 'SUSPENDED'];
    if (!allowed.includes(updates.status)) {
      throw new AppError(`Invalid enrollment status. Allowed: ${allowed.join(', ')}`, 400, 'VALIDATION_ERROR');
    }
    if (updates.status === 'ACTIVE' && !enrollment.batch) {
      throw new AppError('Cannot activate enrollment without placing student in a batch', 400, 'BATCH_REQUIRED');
    }
    enrollment.status = updates.status;
    if (updates.status === 'ACTIVE') {
      enrollment.activatedBy = new mongoose.Types.ObjectId(adminUserId);
      enrollment.activatedAt = new Date();
      await StudentProfile.updateOne(
        { user: enrollment.student },
        { $set: { enrollmentStatus: 'ENROLLED' } }
      );
    }
  }

  await enrollment.save();
  return Enrollment.findById(enrollment._id)
    .populate('student', 'name email status')
    .populate('course', 'title category status')
    .populate('batch', 'name status schedule')
    .populate('application', 'applicationId status');
}

export async function listMyEnrollments(studentId: string) {
  return Enrollment.find({ student: studentId })
    .populate('course', 'title category level duration thumbnail status')
    .populate('batch', 'name status schedule')
    .populate('application', 'applicationId status')
    .sort({ createdAt: -1 });
}
