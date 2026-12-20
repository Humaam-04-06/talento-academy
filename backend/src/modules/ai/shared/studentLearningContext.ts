import mongoose from 'mongoose';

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
  enrollments: StudentLearningRecord[];
  progress: StudentLearningRecord[];
  assignments: StudentLearningRecord[];
  quizHistory: StudentLearningRecord[];
  admissions: StudentLearningRecord[];
  note: string;
}

const STUDENT_FIELDS = ['student', 'studentId', 'user', 'userId', 'studentUser', 'owner'] as const;

const COLLECTION_GROUPS = {
  enrollments: ['enrollments', 'enrollment'],
  progress: ['lessonprogresses', 'lessonprogress', 'progresses', 'progress', 'courseprogresses'],
  assignments: ['assignments', 'assignmentsubmissions', 'submissions'],
  quizHistory: ['quizattempts', 'quizattempt', 'quizresults', 'quizresult'],
  admissions: ['admissionapplications', 'admissionapplication'],
} as const;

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

function summarize(kind: string, doc: Record<string, unknown>): StudentLearningRecord {
  return {
    id: String(doc._id ?? ''),
    kind,
    status: asText(doc.status),
    title: asText(doc.title) ?? asText(doc.courseTitle) ?? asText(doc.name),
    courseId: asText(doc.courseId) ?? asText(doc.course),
    progress: asText(doc.progress) ?? asText(doc.completionPercent),
    score: asText(doc.score) ?? asText(doc.marks),
  };
}

function studentFilter(studentId: string): Record<string, unknown> {
  const objectId = mongoose.Types.ObjectId.isValid(studentId)
    ? new mongoose.Types.ObjectId(studentId)
    : null;
  const clauses: Array<Record<string, unknown>> = [];
  for (const field of STUDENT_FIELDS) {
    clauses.push({ [field]: studentId });
    if (objectId) {
      clauses.push({ [field]: objectId });
    }
  }
  return { $or: clauses };
}

async function listCollectionNames(): Promise<Set<string>> {
  const db = mongoose.connection.db;
  if (!db) {
    return new Set();
  }
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  return new Set(collections.map((collection) => collection.name));
}

async function readOwnedRecords(
  available: Set<string>,
  names: readonly string[],
  kind: string,
  studentId: string
): Promise<StudentLearningRecord[]> {
  const db = mongoose.connection.db;
  if (!db) {
    return [];
  }

  const records: StudentLearningRecord[] = [];
  for (const name of names) {
    if (!available.has(name)) {
      continue;
    }
    const docs = await db.collection(name).find(studentFilter(studentId)).limit(25).toArray();
    for (const doc of docs) {
      records.push(summarize(kind, doc as Record<string, unknown>));
    }
  }
  return records;
}

export async function loadStudentLearningContext(studentId: string): Promise<StudentLearningContext> {
  const available = await listCollectionNames();
  const [enrollments, progress, assignments, quizHistory, admissions] = await Promise.all([
    readOwnedRecords(available, COLLECTION_GROUPS.enrollments, 'enrollment', studentId),
    readOwnedRecords(available, COLLECTION_GROUPS.progress, 'progress', studentId),
    readOwnedRecords(available, COLLECTION_GROUPS.assignments, 'assignment', studentId),
    readOwnedRecords(available, COLLECTION_GROUPS.quizHistory, 'quiz', studentId),
    readOwnedRecords(available, COLLECTION_GROUPS.admissions, 'admission', studentId),
  ]);

  const recordsAvailable =
    enrollments.length + progress.length + assignments.length + quizHistory.length + admissions.length > 0;

  return {
    studentId,
    recordsAvailable,
    enrollments,
    progress,
    assignments,
    quizHistory,
    admissions,
    note: recordsAvailable
      ? 'Only this authenticated student identity and that student\'s own learning records are in scope. Other students are never included.'
      : 'Only this authenticated student identity is in scope. No enrollment, progress, assignment, quiz, or admission records were found for this student. Other students are never included.',
  };
}
