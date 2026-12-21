import mongoose from 'mongoose';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { TeacherProfile } from '../../models/TeacherProfile.model';
import { User } from '../../models/User.model';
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
