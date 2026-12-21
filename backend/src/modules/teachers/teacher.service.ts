import mongoose from 'mongoose';
import { uploadProfilePicture } from '../../integrations/cloudinary.client';
import { Batch } from '../../models/Batch.model';
import { Course } from '../../models/Course.model';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { Enrollment } from '../../models/Enrollment.model';
import { TeacherProfile } from '../../models/TeacherProfile.model';
import { User } from '../../models/User.model';
import { syncAcademyLifecycle } from '../../utils/academyLifecycle';
import { AppError } from '../../utils/apiResponse';

function ensureValidId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

export async function listAllTeachers() {
  const teachers = await User.find({ role: 'teacher' }).sort({ createdAt: -1 }).lean();
  const teacherIds = teachers.map((t) => t._id);

  const profiles = await TeacherProfile.find({ user: { $in: teacherIds } }).lean();
  const assignments = await CourseTeacherAssignment.find({
    teacher: { $in: teacherIds },
    isActive: true,
  })
    .populate('course', 'title category status isPublished')
    .populate('batch', 'name status')
    .lean();

  const profileMap = new Map(profiles.map((p) => [String(p.user), p]));
  const assignmentMap = new Map<string, typeof assignments>();
  for (const assignment of assignments) {
    const key = String(assignment.teacher);
    const list = assignmentMap.get(key) ?? [];
    list.push(assignment);
    assignmentMap.set(key, list);
  }

  return teachers.map((teacher) => ({
    id: String(teacher._id),
    name: teacher.name,
    email: teacher.email,
    role: teacher.role,
    status: teacher.status,
    createdAt: teacher.createdAt,
    profile: profileMap.get(String(teacher._id)) ?? null,
    assignments: assignmentMap.get(String(teacher._id)) ?? [],
  }));
}

export async function getTeacherById(teacherId: string) {
  ensureValidId(teacherId, 'teacher');
  const teacher = await User.findOne({ _id: teacherId, role: 'teacher' }).lean();
  if (!teacher) {
    throw new AppError('Teacher not found', 404, 'TEACHER_NOT_FOUND');
  }

  const profile = await TeacherProfile.findOne({ user: teacher._id })
    .populate('assignedCourses', 'title category status')
    .lean();
  const assignments = await CourseTeacherAssignment.find({ teacher: teacher._id })
    .populate('course', 'title category status isPublished')
    .populate('batch', 'name status')
    .sort({ createdAt: -1 })
    .lean();

  return {
    id: String(teacher._id),
    name: teacher.name,
    email: teacher.email,
    role: teacher.role,
    status: teacher.status,
    createdAt: teacher.createdAt,
    profile,
    assignments,
  };
}

export async function updateTeacher(
  teacherId: string,
  input: {
    name?: string;
    bio?: string;
    expertise?: string[];
    phone?: string;
    availability?: 'available' | 'limited' | 'unavailable';
    status?: 'active' | 'inactive';
  }
) {
  ensureValidId(teacherId, 'teacher');
  const teacher = await User.findOne({ _id: teacherId, role: 'teacher' });
  if (!teacher) {
    throw new AppError('Teacher not found', 404, 'TEACHER_NOT_FOUND');
  }

  if (typeof input.name === 'string' && input.name.trim().length >= 2) {
    teacher.name = input.name.trim();
  }
  if (input.status === 'active' || input.status === 'inactive') {
    teacher.status = input.status;
  }
  await teacher.save();

  const profileUpdates: Record<string, unknown> = {};
  if (typeof input.bio === 'string') profileUpdates.bio = input.bio.trim();
  if (typeof input.phone === 'string') profileUpdates.phone = input.phone.trim();
  if (Array.isArray(input.expertise)) {
    profileUpdates.expertise = input.expertise.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0
    );
  }
  if (
    input.availability === 'available' ||
    input.availability === 'limited' ||
    input.availability === 'unavailable'
  ) {
    profileUpdates.availability = input.availability;
  }

  if (Object.keys(profileUpdates).length > 0) {
    await TeacherProfile.findOneAndUpdate(
      { user: teacher._id },
      { $set: profileUpdates },
      { upsert: true, returnDocument: 'after' }
    );
  }

  return getTeacherById(teacherId);
}

export async function deactivateTeacher(teacherId: string) {
  return updateTeacher(teacherId, { status: 'inactive', availability: 'unavailable' });
}

export async function updateMyTeacherProfile(
  userId: string,
  input: {
    name?: string;
    bio?: string;
    phone?: string;
    expertise?: string[] | string;
    availability?: 'available' | 'limited' | 'unavailable';
    profilePhoto?: string;
  }
) {
  const user = await User.findById(userId);
  if (!user || user.role !== 'teacher') {
    throw new AppError('Teacher profile not found', 404, 'TEACHER_NOT_FOUND');
  }

  if (typeof input.name === 'string' && input.name.trim().length >= 2) {
    user.name = input.name.trim();
    await user.save();
  }

  const updates: Record<string, unknown> = {};
  if (typeof input.bio === 'string') updates.bio = input.bio.trim();
  if (typeof input.phone === 'string') updates.phone = input.phone.trim();
  if (Array.isArray(input.expertise)) {
    updates.expertise = input.expertise.map((item) => item.trim()).filter(Boolean);
  } else if (typeof input.expertise === 'string') {
    updates.expertise = input.expertise
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (
    input.availability === 'available' ||
    input.availability === 'limited' ||
    input.availability === 'unavailable'
  ) {
    updates.availability = input.availability;
  }
  if (typeof input.profilePhoto === 'string' && input.profilePhoto.trim()) {
    try {
      updates.profilePhoto = await uploadProfilePicture(input.profilePhoto.trim());
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload profile photo';
      throw new AppError(message, 502, 'MEDIA_UPLOAD_FAILED');
    }
  }

  await TeacherProfile.findOneAndUpdate(
    { user: user._id },
    { $set: updates },
    { upsert: true, returnDocument: 'after' }
  );

  return getTeacherById(userId);
}

async function teacherCourseIds(teacherId: string): Promise<mongoose.Types.ObjectId[]> {
  const assignments = await CourseTeacherAssignment.find({ teacher: teacherId, isActive: true });
  return assignments.map((item) => item.course);
}

export async function listMyTeacherCourses(teacherId: string) {
  await syncAcademyLifecycle();
  const courseIds = await teacherCourseIds(teacherId);
  return Course.find({ _id: { $in: courseIds } }).sort({ title: 1 });
}

export async function listMyTeacherBatches(teacherId: string) {
  await syncAcademyLifecycle();
  const courseIds = await teacherCourseIds(teacherId);
  return Batch.find({
    $or: [{ teachers: teacherId }, { course: { $in: courseIds } }],
  })
    .populate('course', 'title duration level category status')
    .sort({ createdAt: -1 });
}

export async function listMyTeacherStudents(teacherId: string) {
  const courseIds = await teacherCourseIds(teacherId);
  const batches = await Batch.find({
    $or: [{ teachers: teacherId }, { course: { $in: courseIds } }],
  })
    .populate('course', 'title')
    .select('enrolledStudents course name status');
  const enrollments = await Enrollment.find({
    $or: [
      { batch: { $in: batches.map((batch) => batch._id) } },
      { course: { $in: courseIds } },
    ],
    status: { $in: ['ACTIVE', 'COMPLETED', 'PENDING'] },
  })
    .populate('student', 'name email')
    .populate('course', 'title')
    .populate('batch', 'name status');

  const byStudent = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      courses: Array<{ id: string; title: string }>;
      batches: Array<{ id: string; name: string; course?: { title?: string } | string }>;
    }
  >();

  for (const enrollment of enrollments) {
    const student = enrollment.student as unknown as
      | { _id?: string; name?: string; email?: string }
      | string;
    if (!student || typeof student === 'string') continue;
    const id = String(student._id ?? '');
    if (!id) continue;
    const current = byStudent.get(id) ?? {
      id,
      name: student.name ?? 'Student',
      email: student.email ?? '',
      courses: [],
      batches: [],
    };
    const course = enrollment.course as unknown as { _id?: string; title?: string } | string;
    if (course && typeof course !== 'string') {
      const courseId = String(course._id ?? '');
      if (courseId && !current.courses.some((item) => item.id === courseId)) {
        current.courses.push({ id: courseId, title: course.title ?? 'Course' });
      }
    }
    const batch = enrollment.batch as unknown as
      | { _id?: string; name?: string; status?: string }
      | string;
    if (batch && typeof batch !== 'string') {
      const batchId = String(batch._id ?? '');
      if (batchId && !current.batches.some((item) => item.id === batchId)) {
        current.batches.push({ id: batchId, name: batch.name ?? 'Batch' });
      }
    }
    byStudent.set(id, current);
  }

  return Array.from(byStudent.values());
}
