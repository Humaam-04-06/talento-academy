import mongoose from 'mongoose';
import { Assignment } from '../../models/Assignment.model';
import { AssignmentSubmission } from '../../models/AssignmentSubmission.model';
import { Batch } from '../../models/Batch.model';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { Enrollment } from '../../models/Enrollment.model';
import { AppError } from '../../utils/apiResponse';

function ensureValidId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

export async function createAssignment(
  teacherId: string,
  input: {
    courseId: string;
    batchId?: string;
    title: string;
    instructions: string;
    dueAt?: string | Date;
    status?: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  }
) {
  ensureValidId(input.courseId, 'course');
  if (input.batchId) {
    ensureValidId(input.batchId, 'batch');
    const batch = await Batch.findById(input.batchId);
    if (!batch || String(batch.course) !== input.courseId) {
      throw new AppError('Batch not found under this course', 404, 'BATCH_NOT_FOUND');
    }
  }

  return Assignment.create({
    course: input.courseId,
    batch: input.batchId || undefined,
    teacher: teacherId,
    title: input.title.trim(),
    instructions: input.instructions.trim(),
    dueAt: input.dueAt ? new Date(input.dueAt) : undefined,
    status: input.status ?? 'PUBLISHED',
  });
}

export async function listAssignmentsForUser(
  userId: string,
  role: 'admin' | 'teacher' | 'student',
  filter: { courseId?: string; batchId?: string } = {}
) {
  const query: Record<string, unknown> = {};
  if (filter.courseId) {
    ensureValidId(filter.courseId, 'course');
    query.course = filter.courseId;
  }
  if (filter.batchId) {
    ensureValidId(filter.batchId, 'batch');
    query.batch = filter.batchId;
  }

  if (role === 'teacher') {
    const assignments = await CourseTeacherAssignment.find({
      teacher: userId,
      isActive: true,
    }).lean();
    const courseIds = assignments.map((a) => a.course);
    query.course = filter.courseId ? filter.courseId : { $in: courseIds };
  } else if (role === 'student') {
    const enrollments = await Enrollment.find({
      student: userId,
      status: 'ACTIVE',
    }).lean();
    const courseIds = enrollments.map((e) => e.course);
    query.course = filter.courseId ? filter.courseId : { $in: courseIds };
    query.status = 'PUBLISHED';

    const assignments = await Assignment.find(query)
      .populate('course', 'title category')
      .populate('batch', 'name status')
      .populate('teacher', 'name email')
      .sort({ createdAt: -1 });

    const visible = assignments.filter((assignment) => {
      const courseId = String(
        assignment.course && typeof assignment.course === 'object' && '_id' in assignment.course
          ? assignment.course._id
          : assignment.course
      );
      const enrollment = enrollments.find((item) => String(item.course) === courseId);
      if (!enrollment) return false;
      if (!assignment.batch) return true;
      const batchId = String(
        assignment.batch && typeof assignment.batch === 'object' && '_id' in assignment.batch
          ? assignment.batch._id
          : assignment.batch
      );
      return Boolean(enrollment.batch && String(enrollment.batch) === batchId);
    });

    const submissions = await AssignmentSubmission.find({
      student: userId,
      assignment: { $in: visible.map((assignment) => assignment._id) },
    }).lean();
    const submissionByAssignment = new Map(submissions.map((item) => [String(item.assignment), item]));

    return visible.map((assignment) => {
      const submission = submissionByAssignment.get(String(assignment._id));
      return {
        ...assignment.toObject(),
        submission: submission
          ? {
              id: String(submission._id),
              content: submission.content,
              status: submission.status,
              score: submission.score,
              feedback: submission.feedback,
              createdAt: submission.createdAt,
              gradedAt: submission.gradedAt,
            }
          : null,
      };
    });
  }

  return Assignment.find(query)
    .populate('course', 'title category')
    .populate('batch', 'name status')
    .populate('teacher', 'name email')
    .sort({ createdAt: -1 });
}

export async function submitAssignment(
  studentId: string,
  assignmentId: string,
  input: { content: string; fileUrl?: string }
) {
  ensureValidId(assignmentId, 'assignment');
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment || assignment.status !== 'PUBLISHED') {
    throw new AppError('Published assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
  }

  const activeEnrollment = await Enrollment.findOne({
    student: studentId,
    course: assignment.course,
    status: 'ACTIVE',
  });
  if (!activeEnrollment) {
    throw new AppError(
      'You must have an ACTIVE enrollment in this course to submit assignments',
      403,
      'ENROLLMENT_NOT_ACTIVE'
    );
  }

  if (assignment.batch && String(activeEnrollment.batch ?? '') !== String(assignment.batch)) {
    throw new AppError('This assignment is published for another batch', 403, 'BATCH_MISMATCH');
  }

  return AssignmentSubmission.findOneAndUpdate(
    { assignment: assignment._id, student: studentId },
    {
      $set: {
        content: input.content.trim(),
        fileUrl: input.fileUrl?.trim() || undefined,
        status: 'SUBMITTED',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
}

export async function listSubmissionsForAssignment(
  userId: string,
  role: 'admin' | 'teacher' | 'student',
  assignmentId: string
) {
  ensureValidId(assignmentId, 'assignment');
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new AppError('Assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
  }

  if (role === 'student') {
    return AssignmentSubmission.find({ assignment: assignment._id, student: userId })
      .populate('student', 'name email')
      .sort({ createdAt: -1 });
  }

  if (role === 'teacher') {
    const teacherAssignment = await CourseTeacherAssignment.findOne({
      course: assignment.course,
      teacher: userId,
      isActive: true,
    });
    if (!teacherAssignment) {
      throw new AppError(
        'You are not assigned to this course',
        403,
        'COURSE_ASSIGNMENT_FORBIDDEN'
      );
    }
  }

  return AssignmentSubmission.find({ assignment: assignment._id })
    .populate('student', 'name email')
    .populate('gradedBy', 'name email')
    .sort({ createdAt: -1 });
}

export async function gradeAssignmentSubmission(
  teacherId: string,
  role: 'admin' | 'teacher',
  submissionId: string,
  input: { score: number; feedback?: string }
) {
  ensureValidId(submissionId, 'submission');
  const submission = await AssignmentSubmission.findById(submissionId);
  if (!submission) {
    throw new AppError('Assignment submission not found', 404, 'SUBMISSION_NOT_FOUND');
  }

  const assignment = await Assignment.findById(submission.assignment);
  if (!assignment) {
    throw new AppError('Assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
  }

  if (role === 'teacher') {
    const teacherAssignment = await CourseTeacherAssignment.findOne({
      course: assignment.course,
      teacher: teacherId,
      isActive: true,
    });
    if (!teacherAssignment) {
      throw new AppError(
        'You are not assigned to grade submissions for this course',
        403,
        'COURSE_ASSIGNMENT_FORBIDDEN'
      );
    }
  }

  submission.score = input.score;
  submission.feedback = input.feedback?.trim() ?? '';
  submission.status = 'GRADED';
  submission.gradedBy = new mongoose.Types.ObjectId(teacherId);
  submission.gradedAt = new Date();
  await submission.save();

  return submission;
}
