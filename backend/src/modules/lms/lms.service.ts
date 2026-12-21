import mongoose from 'mongoose';
import { uploadProfilePicture } from '../../integrations/cloudinary.client';
import { AdmissionApplication } from '../../models/AdmissionApplication.model';
import { Assignment } from '../../models/Assignment.model';
import { AssignmentSubmission } from '../../models/AssignmentSubmission.model';
import { Batch } from '../../models/Batch.model';
import { Course } from '../../models/Course.model';
import { CourseModule } from '../../models/CourseModule.model';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { Enrollment } from '../../models/Enrollment.model';
import { LearningMaterial } from '../../models/LearningMaterial.model';
import { Lesson } from '../../models/Lesson.model';
import { StudentProfile } from '../../models/StudentProfile.model';
import { TeacherProfile } from '../../models/TeacherProfile.model';
import { User } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';
import {
  activateCourseFromBatch,
  deriveBatchStatus,
  refreshCourseAdmission,
  syncAcademyLifecycle,
} from './lifecycle';

const CLASS_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

function ensureId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

function normalizeClassDays(days: unknown): string[] {
  if (!Array.isArray(days)) return [];
  const selected = new Set(
    days
      .filter((day): day is string => typeof day === 'string')
      .map((day) => day.trim())
  );
  return CLASS_DAYS.filter((day) => selected.has(day));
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
    { upsert: true, new: true }
  );

  return getStudentProfile(userId);
}

export async function listTeachers() {
  const teachers = await User.find({ role: 'teacher' }).sort({ createdAt: -1 }).lean();
  const profiles = await TeacherProfile.find({
    user: { $in: teachers.map((teacher) => teacher._id) },
  }).lean();
  const assignments = await CourseTeacherAssignment.find({ isActive: true })
    .populate('course', 'title')
    .lean();
  const profileByUser = new Map(profiles.map((profile) => [String(profile.user), profile]));

  return teachers.map((teacher) => ({
    id: String(teacher._id),
    name: teacher.name,
    email: teacher.email,
    status: teacher.status,
    createdAt: teacher.createdAt,
    profile: profileByUser.get(String(teacher._id)) ?? null,
    assignments: assignments
      .filter((item) => String(item.teacher) === String(teacher._id))
      .map((item) => ({
        id: String(item._id),
        course: item.course,
        batch: item.batch,
        isActive: item.isActive,
      })),
  }));
}

export async function getTeacherProfile(userId: string) {
  const user = await User.findById(userId);
  if (!user || user.role !== 'teacher') {
    throw new AppError('Teacher profile not found', 404, 'TEACHER_NOT_FOUND');
  }
  const profile = await TeacherProfile.findOne({ user: user._id }).populate('assignedCourses', 'title status');
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    status: user.status,
    createdAt: user.createdAt,
    profile,
  };
}

export async function updateTeacherProfile(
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
  if (input.availability === 'available' || input.availability === 'limited' || input.availability === 'unavailable') {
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
    { upsert: true, new: true }
  );

  return getTeacherProfile(userId);
}

export async function assignTeacherToCourse(input: {
  teacherId: string;
  courseId: string;
  batchId?: string;
  assignedBy: string;
}) {
  ensureId(input.teacherId, 'teacher');
  ensureId(input.courseId, 'course');
  const teacher = await User.findById(input.teacherId);
  const course = await Course.findById(input.courseId);
  if (!teacher || teacher.role !== 'teacher') {
    throw new AppError('Teacher not found', 404, 'TEACHER_NOT_FOUND');
  }
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  const assignment = await CourseTeacherAssignment.findOneAndUpdate(
    {
      course: course._id,
      teacher: teacher._id,
      batch: input.batchId && mongoose.Types.ObjectId.isValid(input.batchId) ? input.batchId : null,
    },
    {
      $set: {
        assignedBy: input.assignedBy,
        isActive: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await TeacherProfile.updateOne(
    { user: teacher._id },
    { $addToSet: { assignedCourses: course._id } }
  );

  return assignment;
}

async function teacherCourseIds(teacherId: string): Promise<mongoose.Types.ObjectId[]> {
  const assignments = await CourseTeacherAssignment.find({ teacher: teacherId, isActive: true });
  return assignments.map((item) => item.course);
}

export async function listTeacherCourses(teacherId: string) {
  await syncAcademyLifecycle();
  const courseIds = await teacherCourseIds(teacherId);
  return Course.find({ _id: { $in: courseIds } }).sort({ title: 1 });
}

async function teacherBatchFilter(teacherId: string) {
  const courseIds = await teacherCourseIds(teacherId);
  return {
    $or: [{ teachers: teacherId }, { course: { $in: courseIds } }],
  };
}

export async function listTeacherBatches(teacherId: string) {
  await syncAcademyLifecycle();
  return Batch.find(await teacherBatchFilter(teacherId))
    .populate('course', 'title duration level category status')
    .sort({ createdAt: -1 });
}

export async function listTeacherStudents(teacherId: string) {
  const batches = await Batch.find(await teacherBatchFilter(teacherId))
    .populate('course', 'title')
    .select('enrolledStudents course name status');
  const enrollments = await Enrollment.find({
    $or: [{ batch: { $in: batches.map((batch) => batch._id) } }, { course: { $in: await teacherCourseIds(teacherId) } }],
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
    const student = enrollment.student as unknown as { _id?: string; name?: string; email?: string } | string;
    if (!student || typeof student === 'string') continue;
    const id = String(student._id ?? '');
    if (!id) continue;
    const current = byStudent.get(id) ?? { id, name: student.name ?? 'Student', email: student.email ?? '', courses: [], batches: [] };
    const course = enrollment.course as unknown as { _id?: string; title?: string } | string;
    if (course && typeof course !== 'string') {
      const courseId = String(course._id ?? '');
      if (courseId && !current.courses.some((item) => item.id === courseId)) {
        current.courses.push({ id: courseId, title: course.title ?? 'Course' });
      }
    }
    const batch = enrollment.batch as unknown as { _id?: string; name?: string; status?: string } | string;
    if (batch && typeof batch !== 'string') {
      const batchId = String(batch._id ?? '');
      if (batchId && !current.batches.some((item) => item.id === batchId)) {
        current.batches.push({
          id: batchId,
          name: batch.name ?? 'Batch',
          course: typeof course !== 'string' ? course.title : undefined,
        });
      }
    }
    byStudent.set(id, current);
  }

  for (const batch of batches) {
    for (const studentId of batch.enrolledStudents) {
      const id = String(studentId);
      if (byStudent.has(id)) continue;
      const student = await User.findById(id);
      if (!student) continue;
      const course = batch.course as unknown as { title?: string } | string;
      byStudent.set(id, {
        id,
        name: student.name,
        email: student.email,
        courses:
          course && typeof course !== 'string' && course.title
            ? [{ id: String((batch.course as unknown as { _id?: unknown })._id ?? ''), title: course.title }]
            : [],
        batches: [{ id: String(batch._id), name: batch.name, course: typeof course !== 'string' ? course.title : undefined }],
      });
    }
  }

  return [...byStudent.values()];
}

export async function listBatches() {
  await syncAcademyLifecycle();
  return Batch.find().populate('course', 'title status admissionOpen admissionDeadline').populate('teachers', 'name email').sort({ createdAt: -1 });
}

export async function createBatch(input: {
  courseId: string;
  name: string;
  teacherIds?: string[];
  capacity?: number;
  startDate?: string;
  endDate?: string;
  timeSlot?: string;
  days?: string[];
}) {
  ensureId(input.courseId, 'course');
  const course = await Course.findById(input.courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }
  if (!input.startDate || !input.endDate) {
    throw new AppError('Batch start date and end date are required', 400, 'VALIDATION_ERROR');
  }

  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new AppError('Batch dates are invalid', 400, 'VALIDATION_ERROR');
  }
  if (endDate.getTime() < startDate.getTime()) {
    throw new AppError('Batch end date must be on or after the start date', 400, 'VALIDATION_ERROR');
  }

  const days = normalizeClassDays(input.days);
  if (days.length === 0) {
    throw new AppError('Select at least one class day', 400, 'VALIDATION_ERROR');
  }

  const batch = await Batch.create({
    course: course._id,
    name: input.name.trim(),
    teachers: (input.teacherIds ?? []).filter((id) => mongoose.Types.ObjectId.isValid(id)),
    capacity: input.capacity,
    schedule: {
      startDate,
      endDate,
      days,
      timeSlot: input.timeSlot,
      timezone: 'Asia/Karachi',
    },
    status: deriveBatchStatus(startDate, endDate),
  });

  await activateCourseFromBatch(String(course._id), startDate);
  await syncAcademyLifecycle(true);
  return Batch.findById(batch._id).populate('course', 'title status admissionOpen admissionDeadline');
}

export async function updateBatch(batchId: string, updates: Record<string, unknown>) {
  ensureId(batchId, 'batch');
  const batch = await Batch.findById(batchId);
  if (!batch) {
    throw new AppError('Batch not found', 404, 'BATCH_NOT_FOUND');
  }

  if (typeof updates.name === 'string' && updates.name.trim()) {
    batch.name = updates.name.trim();
  }
  if (typeof updates.courseId === 'string' && updates.courseId) {
    ensureId(updates.courseId, 'course');
    const course = await Course.findById(updates.courseId);
    if (!course) {
      throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
    }
    batch.course = course._id;
  }
  if (typeof updates.timeSlot === 'string') {
    batch.schedule.timeSlot = updates.timeSlot;
  }
  if (Array.isArray(updates.days)) {
    const days = normalizeClassDays(updates.days);
    if (days.length === 0) {
      throw new AppError('Select at least one class day', 400, 'VALIDATION_ERROR');
    }
    batch.schedule.days = days;
  }
  if (typeof updates.startDate === 'string' && updates.startDate) {
    batch.schedule.startDate = new Date(updates.startDate);
  }
  if (typeof updates.endDate === 'string' && updates.endDate) {
    batch.schedule.endDate = new Date(updates.endDate);
  }
  if (typeof updates.status === 'string') {
    const allowed = ['UNDER_REGISTRATION', 'STARTED', 'ENDED', 'CANCELLED', 'UPCOMING', 'ACTIVE', 'COMPLETED'];
    if (!allowed.includes(updates.status)) {
      throw new AppError('Invalid batch status', 400, 'VALIDATION_ERROR');
    }
    batch.status = updates.status as typeof batch.status;
  } else {
    batch.status = deriveBatchStatus(batch.schedule.startDate, batch.schedule.endDate, batch.status);
  }

  if (!batch.schedule.startDate || !batch.schedule.endDate) {
    throw new AppError('Batch start date and end date are required', 400, 'VALIDATION_ERROR');
  }

  await batch.save();
  if (batch.status !== 'CANCELLED') {
    batch.status = deriveBatchStatus(batch.schedule.startDate, batch.schedule.endDate, batch.status);
    await batch.save();
    await activateCourseFromBatch(String(batch.course), batch.schedule.startDate);
  }
  await refreshCourseAdmission(String(batch.course));
  await syncAcademyLifecycle(true);
  return Batch.findById(batch._id).populate('course', 'title status admissionOpen admissionDeadline');
}

export async function listEnrollments() {
  return Enrollment.find()
    .populate('student', 'name email')
    .populate('course', 'title')
    .populate('batch', 'name status')
    .sort({ createdAt: -1 });
}

export async function createEnrollment(input: {
  studentId: string;
  courseId: string;
  batchId?: string;
  applicationId?: string;
}) {
  ensureId(input.studentId, 'student');
  ensureId(input.courseId, 'course');
  return Enrollment.create({
    student: input.studentId,
    course: input.courseId,
    batch: input.batchId || undefined,
    application: input.applicationId || undefined,
    status: 'PENDING',
  });
}

export async function updateEnrollmentStatus(
  enrollmentId: string,
  status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'SUSPENDED',
  actorId: string
) {
  ensureId(enrollmentId, 'enrollment');
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) {
    throw new AppError('Enrollment not found', 404, 'ENROLLMENT_NOT_FOUND');
  }
  enrollment.status = status;
  if (status === 'ACTIVE') {
    enrollment.activatedBy = new mongoose.Types.ObjectId(actorId);
    enrollment.activatedAt = new Date();
    if (enrollment.batch) {
      await Batch.updateOne({ _id: enrollment.batch }, { $addToSet: { enrolledStudents: enrollment.student } });
    }
  }
  await enrollment.save();
  return enrollment;
}

export async function listMyEnrollments(studentId: string) {
  await syncAcademyLifecycle();
  return Enrollment.find({ student: studentId })
    .populate('course', 'title category level duration status description admissionDeadline')
    .populate('batch', 'name status schedule')
    .sort({ createdAt: -1 });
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

  return {
    course,
    enrollment,
    application,
    modules,
    lessons,
    materials,
  };
}

export async function listAssignmentsForUser(user: { id: string; role: string }) {
  if (user.role === 'admin') {
    return Assignment.find().populate('course', 'title').populate('batch', 'name').sort({ createdAt: -1 });
  }
  if (user.role === 'teacher') {
    return Assignment.find({ teacher: user.id }).populate('course', 'title').populate('batch', 'name status').sort({ createdAt: -1 });
  }

  const enrollments = await Enrollment.find({ student: user.id, status: { $in: ['ACTIVE', 'COMPLETED'] } });
  const courseIds = enrollments.map((item) => item.course);
  return Assignment.find({ course: { $in: courseIds }, status: 'PUBLISHED' })
    .populate('course', 'title')
    .sort({ createdAt: -1 });
}

export async function createAssignment(
  teacherId: string,
  input: { courseId: string; batchId?: string; title: string; instructions: string; dueAt?: string }
) {
  ensureId(input.courseId, 'course');
  const assigned = await CourseTeacherAssignment.findOne({
    teacher: teacherId,
    course: input.courseId,
    isActive: true,
  });
  if (!assigned) {
    throw new AppError('You can create assignments only for assigned courses', 403, 'AUTH_FORBIDDEN');
  }
  if (!input.batchId) {
    throw new AppError('batchId is required', 400, 'VALIDATION_ERROR');
  }
  ensureId(input.batchId, 'batch');
  const batch = await Batch.findById(input.batchId);
  if (!batch || String(batch.course) !== input.courseId) {
    throw new AppError('Selected batch does not belong to this course', 400, 'VALIDATION_ERROR');
  }
  return Assignment.create({
    course: input.courseId,
    batch: batch._id,
    teacher: teacherId,
    title: input.title.trim(),
    instructions: input.instructions.trim(),
    dueAt: input.dueAt ? new Date(input.dueAt) : undefined,
    status: 'PUBLISHED',
  });
}

export async function listSubmissions(assignmentId: string, user: { id: string; role: string }) {
  ensureId(assignmentId, 'assignment');
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new AppError('Assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
  }
  if (user.role === 'teacher' && String(assignment.teacher) !== user.id) {
    throw new AppError('You can view submissions only for your assignments', 403, 'AUTH_FORBIDDEN');
  }
  const filter: Record<string, unknown> = { assignment: assignment._id };
  if (user.role === 'student') {
    filter.student = user.id;
  }
  return AssignmentSubmission.find(filter).populate('student', 'name email').sort({ createdAt: -1 });
}

export async function submitAssignment(
  studentId: string,
  assignmentId: string,
  input: { content: string; fileUrl?: string }
) {
  ensureId(assignmentId, 'assignment');
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment || assignment.status !== 'PUBLISHED') {
    throw new AppError('Assignment is not available', 404, 'ASSIGNMENT_NOT_FOUND');
  }
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: assignment.course,
    status: 'ACTIVE',
  });
  if (!enrollment) {
    throw new AppError('Active enrollment is required to submit this assignment', 403, 'AUTH_FORBIDDEN');
  }
  return AssignmentSubmission.findOneAndUpdate(
    { assignment: assignment._id, student: studentId },
    {
      $set: {
        content: input.content.trim(),
        fileUrl: input.fileUrl,
        status: 'SUBMITTED',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
}

export async function gradeSubmission(
  teacherId: string,
  submissionId: string,
  input: { score: number; feedback?: string }
) {
  ensureId(submissionId, 'submission');
  const submission = await AssignmentSubmission.findById(submissionId);
  if (!submission) {
    throw new AppError('Submission not found', 404, 'SUBMISSION_NOT_FOUND');
  }
  const assignment = await Assignment.findById(submission.assignment);
  if (!assignment || String(assignment.teacher) !== teacherId) {
    throw new AppError('You can grade only your own assignment submissions', 403, 'AUTH_FORBIDDEN');
  }
  submission.score = input.score;
  submission.feedback = input.feedback;
  submission.status = 'GRADED';
  submission.gradedBy = new mongoose.Types.ObjectId(teacherId);
  submission.gradedAt = new Date();
  await submission.save();
  return submission;
}
