import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { uploadProfilePicture } from '../../integrations/cloudinary.client';
import {
  AdmissionApplication,
  AdmissionStatus,
} from '../../models/AdmissionApplication.model';
import { Batch } from '../../models/Batch.model';
import { Course } from '../../models/Course.model';
import { Enrollment } from '../../models/Enrollment.model';
import { StudentProfile } from '../../models/StudentProfile.model';
import { User } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';
import { syncAcademyLifecycle } from '../lms/lifecycle';
import { SubmitAdmissionInput } from './admission.validation';

const SALT_ROUNDS = 10;

function generateApplicationId(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TA-${year}-${suffix}`;
}

export async function submitAdmissionApplication(input: SubmitAdmissionInput) {
  // Server-side validation: course must exist, be published, and open for admission
  await syncAcademyLifecycle();
  const course = await Course.findById(input.courseId);
  if (!course || !course.isPublished || !course.admissionOpen || course.status !== 'PUBLISHED') {
    throw new AppError(
      'Selected course is not available or not open for admission',
      400,
      'COURSE_NOT_OPEN_FOR_ADMISSION'
    );
  }

  const existingUser = await User.findOne({ email: input.email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'AUTH_EMAIL_EXISTS');
  }

  let profilePhotoUrl = '';
  if (input.profilePhoto) {
    try {
      profilePhotoUrl = await uploadProfilePicture(input.profilePhoto);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload profile photo';
      throw new AppError(message, 502, 'MEDIA_UPLOAD_FAILED');
    }
  }

  let documentUrl = '';
  if (input.identityOrEducationDocument) {
    try {
      documentUrl = await uploadProfilePicture(input.identityOrEducationDocument);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to upload identity or education document';
      throw new AppError(message, 502, 'MEDIA_UPLOAD_FAILED');
    }
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  // Admission flow always creates a STUDENT account
  const user = await User.create({
    name: input.fullName,
    email: input.email,
    passwordHash,
    role: 'student',
    status: 'active',
  });

  await StudentProfile.create({
    user: user._id,
    mobile: input.mobile,
    cnic: input.cnic,
    city: input.city,
    profilePhoto: profilePhotoUrl,
    identityOrEducationDocument: documentUrl,
    educationLevel: input.educationLevel,
    institutionName: input.institutionName,
    passingYear: input.passingYear,
    learningGoal: input.learningGoal ?? '',
    enrollmentStatus: 'APPLICANT',
  });

  const application = await AdmissionApplication.create({
    applicationId: generateApplicationId(),
    user: user._id,
    course: course._id,
    applicantSnapshot: {
      fullName: input.fullName,
      mobile: input.mobile,
      email: input.email,
      cnic: input.cnic,
      city: input.city,
      profilePhoto: profilePhotoUrl,
      identityOrEducationDocument: documentUrl,
      educationLevel: input.educationLevel,
      institutionName: input.institutionName,
      passingYear: input.passingYear,
      learningGoal: input.learningGoal ?? '',
      consent: input.consent,
    },
    status: 'PENDING_REVIEW',
  });

  return application;
}

export async function listMyAdmissionApplications(userId: string) {
  return AdmissionApplication.find({ user: userId })
    .populate('course', 'title category level status isPublished admissionOpen')
    .sort({ createdAt: -1 });
}

export async function listAdmissionApplications(status?: string) {
  const filter: Record<string, unknown> = {};
  if (status) {
    filter.status = status;
  }

  return AdmissionApplication.find(filter)
    .populate('course', 'title category level status isPublished admissionOpen')
    .populate('user', 'name email role status')
    .sort({ createdAt: -1 });
}

export async function getAdmissionApplicationById(id: string) {
  const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { applicationId: id };
  const application = await AdmissionApplication.findOne(query)
    .populate('course', 'title category level status isPublished admissionOpen')
    .populate('user', 'name email role status')
    .populate('reviewedBy', 'name email role');

  if (!application) {
    throw new AppError('Admission application not found', 404, 'ADMISSION_NOT_FOUND');
  }

  return application;
}

export async function updateAdmissionStatus(
  id: string,
  status: AdmissionStatus,
  reviewerId: string,
  reviewNotes?: string
) {
  const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { applicationId: id };
  const application = await AdmissionApplication.findOne(query);
  if (!application) {
    throw new AppError('Admission application not found', 404, 'ADMISSION_NOT_FOUND');
  }

  application.status = status;
  application.reviewedBy = new mongoose.Types.ObjectId(reviewerId);
  application.reviewedAt = new Date();
  if (reviewNotes !== undefined) {
    application.reviewNotes = reviewNotes;
  }
  await application.save();

  if (status === 'APPROVED') {
    await StudentProfile.updateOne(
      { user: application.user },
      { $set: { enrollmentStatus: 'ENROLLED' } }
    );

    const batch = await Batch.findOne({
      course: application.course,
      status: { $in: ['UNDER_REGISTRATION', 'STARTED', 'UPCOMING', 'ACTIVE'] },
    }).sort({ createdAt: -1 });

    const enrollment = await Enrollment.findOneAndUpdate(
      { student: application.user, course: application.course },
      {
        $set: {
          application: application._id,
          batch: batch?._id,
          status: 'ACTIVE',
          activatedBy: reviewerId,
          activatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    if (batch && enrollment) {
      await Batch.updateOne({ _id: batch._id }, { $addToSet: { enrolledStudents: application.user } });
    }
  }

  return application;
}
