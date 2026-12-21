import mongoose from 'mongoose';
import { AdmissionApplication } from '../../../models/AdmissionApplication.model';
import { Assignment } from '../../../models/Assignment.model';
import { AssignmentSubmission } from '../../../models/AssignmentSubmission.model';
import { Enrollment } from '../../../models/Enrollment.model';
import { QuizAttempt } from '../../../models/QuizAttempt.model';

export interface StudentLearningRecord {
  id: string;
  kind: string;
  status?: string;
  title?: string;
  courseId?: string;
  progress?: string;
  score?: string;
}

export interface StudentLearningContext {
  studentId: string;
  recordsAvailable: boolean;
  authorizedCourseIds: string[];
  enrollments: StudentLearningRecord[];
  progress: StudentLearningRecord[];
  assignments: StudentLearningRecord[];
  quizHistory: StudentLearningRecord[];
  admissions: StudentLearningRecord[];
  note: string;
}

function asText(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  if (value && typeof value === 'object' && 'toString' in value) {
    const text = String(value);
    if (text && text !== '[object Object]') {
      return text;
    }
  }
  return undefined;
}

function populatedTitle(value: unknown): string | undefined {
  if (value && typeof value === 'object' && 'title' in value) {
    return asText((value as { title?: unknown }).title);
  }
  return undefined;
}

function populatedId(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'object' && '_id' in value) {
    return asText((value as { _id?: unknown })._id);
  }
  return asText(value);
}

export async function loadStudentLearningContext(studentId: string): Promise<StudentLearningContext> {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    return emptyContext(studentId, 'Authenticated student identity is invalid.');
  }

  const studentObjectId = new mongoose.Types.ObjectId(studentId);

  const [enrollments, admissions, quizAttempts, submissions] = await Promise.all([
    Enrollment.find({ student: studentObjectId }).populate('course', 'title').lean(),
    AdmissionApplication.find({ user: studentObjectId }).populate('course', 'title').lean(),
    QuizAttempt.find({ student: studentObjectId }).populate('quiz', 'title course').lean(),
    AssignmentSubmission.find({ student: studentObjectId }).populate('assignment', 'title course').lean(),
  ]);

  const enrollmentRecords: StudentLearningRecord[] = enrollments.map((item) => ({
    id: String(item._id),
    kind: 'enrollment',
    status: item.status,
    title: populatedTitle(item.course) ?? 'Enrolled course',
    courseId: populatedId(item.course),
  }));

  const admissionRecords: StudentLearningRecord[] = admissions.map((item) => ({
    id: String(item._id),
    kind: 'admission',
    status: item.status,
    title: populatedTitle(item.course) ?? item.applicationId,
    courseId: populatedId(item.course),
  }));

  const assignmentRecords: StudentLearningRecord[] = submissions.map((item) => {
    const assignment = item.assignment as { title?: string; course?: unknown } | undefined;
    return {
      id: String(item._id),
      kind: 'assignment',
      status: item.status,
      title: assignment?.title ?? 'Assignment submission',
      courseId: populatedId(assignment?.course),
      score: item.score !== undefined ? String(item.score) : undefined,
    };
  });

  const quizRecords: StudentLearningRecord[] = quizAttempts.map((item) => {
    const quiz = item.quiz as { title?: string; course?: unknown } | undefined;
    return {
      id: String(item._id),
      kind: 'quiz',
      status: item.status,
      title: quiz?.title ?? `Quiz attempt ${item.attemptNumber}`,
      courseId: populatedId(quiz?.course),
    };
  });

  const authorizedCourseIds = [
    ...new Set(
      enrollmentRecords
        .filter((record) => record.status === 'ACTIVE' || record.status === 'COMPLETED')
        .map((record) => record.courseId)
        .filter((value): value is string => Boolean(value))
    ),
  ];

  const publishedAssignments = authorizedCourseIds.length
    ? await Assignment.find({ course: { $in: authorizedCourseIds }, status: 'PUBLISHED' }).lean()
    : [];
  const publishedAssignmentRecords: StudentLearningRecord[] = publishedAssignments.map((item) => ({
    id: String(item._id),
    kind: 'assignment',
    status: item.status,
    title: item.title,
    courseId: String(item.course),
  }));

  const recordsAvailable =
    enrollmentRecords.length +
      admissionRecords.length +
      quizRecords.length +
      assignmentRecords.length +
      publishedAssignmentRecords.length >
    0;

  return {
    studentId,
    recordsAvailable,
    authorizedCourseIds,
    enrollments: enrollmentRecords,
    progress: [],
    assignments: [...publishedAssignmentRecords, ...assignmentRecords],
    quizHistory: quizRecords,
    admissions: admissionRecords,
    note: recordsAvailable
      ? 'Only this authenticated student identity and that student\'s own learning records are in scope. Other students are never included. Backend authorization is applied before any retrieved material is used.'
      : 'Only this authenticated student identity is in scope. No enrollment, progress, assignment, quiz, or admission records were found for this student. Other students are never included.',
  };
}

function emptyContext(studentId: string, note: string): StudentLearningContext {
  return {
    studentId,
    recordsAvailable: false,
    authorizedCourseIds: [],
    enrollments: [],
    progress: [],
    assignments: [],
    quizHistory: [],
    admissions: [],
    note,
  };
}
