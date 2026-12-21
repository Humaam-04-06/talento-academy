import mongoose from 'mongoose';
import { Batch } from '../../models/Batch.model';
import { Course } from '../../models/Course.model';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { TeacherProfile } from '../../models/TeacherProfile.model';
import { User } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';

function ensureValidId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

export async function assignTeacherToCourse(input: {
  courseId: string;
  teacherId: string;
  batchId?: string | null;
  assignedByUserId: string;
}) {
  ensureValidId(input.courseId, 'course');
  ensureValidId(input.teacherId, 'teacher');

  const course = await Course.findById(input.courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  const teacher = await User.findOne({ _id: input.teacherId, role: 'teacher' });
  if (!teacher) {
    throw new AppError('Teacher not found', 404, 'TEACHER_NOT_FOUND');
  }

  let batchObjectId: mongoose.Types.ObjectId | null = null;
  if (input.batchId) {
    ensureValidId(input.batchId, 'batch');
    const batch = await Batch.findById(input.batchId);
    if (!batch || String(batch.course) !== String(course._id)) {
      throw new AppError('Batch not found under this course', 404, 'BATCH_NOT_FOUND');
    }
    batchObjectId = batch._id;
  }

  const assignment = await CourseTeacherAssignment.findOneAndUpdate(
    { course: course._id, teacher: teacher._id, batch: batchObjectId },
    {
      $set: {
        isActive: true,
        assignedBy: input.assignedByUserId,
      },
    },
    { upsert: true, returnDocument: 'after' }
  )
    .populate('course', 'title category status')
    .populate('teacher', 'name email status')
    .populate('batch', 'name status');

  await TeacherProfile.updateOne(
    { user: teacher._id },
    { $addToSet: { assignedCourses: course._id } }
  );

  if (batchObjectId) {
    await Batch.updateOne({ _id: batchObjectId }, { $addToSet: { teachers: teacher._id } });
  }

  return assignment;
}

export async function unassignTeacher(assignmentId: string) {
  ensureValidId(assignmentId, 'assignment');
  const assignment = await CourseTeacherAssignment.findByIdAndUpdate(
    assignmentId,
    { $set: { isActive: false } },
    { returnDocument: 'after' }
  );
  if (!assignment) {
    throw new AppError('Course teacher assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
  }

  if (assignment.batch) {
    await Batch.updateOne(
      { _id: assignment.batch },
      { $pull: { teachers: assignment.teacher } }
    );
  }

  const remainingActiveForCourse = await CourseTeacherAssignment.countDocuments({
    course: assignment.course,
    teacher: assignment.teacher,
    isActive: true,
  });
  if (remainingActiveForCourse === 0) {
    await TeacherProfile.updateOne(
      { user: assignment.teacher },
      { $pull: { assignedCourses: assignment.course } }
    );
  }

  return assignment;
}

export async function listAssignmentsByCourse(courseId: string) {
  ensureValidId(courseId, 'course');
  return CourseTeacherAssignment.find({ course: courseId, isActive: true })
    .populate('teacher', 'name email status')
    .populate('batch', 'name status')
    .sort({ createdAt: -1 });
}

export async function listAssignmentsByTeacher(teacherId: string) {
  ensureValidId(teacherId, 'teacher');
  return CourseTeacherAssignment.find({ teacher: teacherId, isActive: true })
    .populate('course', 'title category status isPublished')
    .populate('batch', 'name status')
    .sort({ createdAt: -1 });
}

export async function listAllCourseAssignments() {
  return CourseTeacherAssignment.find({ isActive: true })
    .populate('course', 'title category status')
    .populate('teacher', 'name email status')
    .populate('batch', 'name status')
    .sort({ createdAt: -1 });
}
