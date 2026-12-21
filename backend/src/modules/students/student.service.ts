import mongoose from 'mongoose';
import { uploadProfilePicture } from '../../integrations/cloudinary.client';
import { AdmissionApplication } from '../../models/AdmissionApplication.model';
import { Course } from '../../models/Course.model';
import { CourseModule } from '../../models/CourseModule.model';
import { Enrollment } from '../../models/Enrollment.model';
import { LearningMaterial } from '../../models/LearningMaterial.model';
import { Lesson } from '../../models/Lesson.model';
import { StudentProfile } from '../../models/StudentProfile.model';
import { User } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';

function ensureId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

export async function listStudents() {
  const students = await User.find({ role: 'student' }).sort({ createdAt: -1 }).lean();
  const profiles = await StudentProfile.find({
    user: { $in: students.map((student) => student._id) },
  }).lean();
  const profileByUser = new Map(profiles.map((profile) => [String(profile.user), profile]));

  return students.map((student) => ({
    id: String(student._id),
    name: student.name,
    email: student.email,
    status: student.status,
    createdAt: student.createdAt,
    profile: profileByUser.get(String(student._id)) ?? null,
  }));
}

export async function getStudentProfile(userId: string) {
  const user = await User.findById(userId);
  if (!user || user.role !== 'student') {
    throw new AppError('Student profile not found', 404, 'STUDENT_NOT_FOUND');
  }
  const profile = await StudentProfile.findOne({ user: user._id });
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    status: user.status,
    createdAt: user.createdAt,
    profile,
  };
}

export async function updateStudentProfile(
  userId: string,
  input: { name?: string; bio?: string; city?: string; mobile?: string; profilePhoto?: string }
) {
  const user = await User.findById(userId);
  if (!user || user.role !== 'student') {
    throw new AppError('Student profile not found', 404, 'STUDENT_NOT_FOUND');
  }

  if (typeof input.name === 'string' && input.name.trim().length >= 2) {
    user.name = input.name.trim();
    await user.save();
  }

  const updates: Record<string, unknown> = {};
  if (typeof input.bio === 'string') updates.bio = input.bio.trim();
  if (typeof input.city === 'string') updates.city = input.city.trim();
  if (typeof input.mobile === 'string') updates.mobile = input.mobile.trim();
  if (typeof input.profilePhoto === 'string' && input.profilePhoto.trim()) {
    try {
      updates.profilePhoto = await uploadProfilePicture(input.profilePhoto.trim());
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload profile photo';
      throw new AppError(message, 502, 'MEDIA_UPLOAD_FAILED');
    }
  }

  await StudentProfile.findOneAndUpdate(
    { user: user._id },
    { $set: updates },
    { upsert: true, returnDocument: 'after' }
  );

  return getStudentProfile(userId);
}

export async function getStudentCourseDetail(studentId: string, courseId: string) {
  ensureId(courseId, 'course');
  const [enrollment, application] = await Promise.all([
    Enrollment.findOne({ student: studentId, course: courseId })
      .populate('course')
      .populate('batch', 'name status schedule'),
    AdmissionApplication.findOne({ user: studentId, course: courseId }).sort({ createdAt: -1 }),
  ]);

  if (!enrollment && !application) {
    throw new AppError('Course is not available for this student', 404, 'COURSE_NOT_FOUND');
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  const modules = await CourseModule.find({ course: course._id }).sort({ sortOrder: 1 });
  const lessons = await Lesson.find({ course: course._id }).sort({ sortOrder: 1 });
  const materials = await LearningMaterial.find({ course: course._id }).sort({ createdAt: 1 });

  return { course, enrollment, application, modules, lessons, materials };
}
