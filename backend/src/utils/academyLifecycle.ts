import { Batch, type BatchStatus } from '../models/Batch.model';
import { Course } from '../models/Course.model';

const CANCELLED: BatchStatus[] = ['CANCELLED'];

export function parseCalendarDate(value?: string | Date | null): Date | undefined {
  if (!value) return undefined;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value;
  }

  const text = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(text);
  if (match) {
    const hours = match[4] !== undefined ? Number(match[4]) : 12;
    const minutes = match[5] !== undefined ? Number(match[5]) : 0;
    const seconds = match[6] !== undefined ? Number(match[6]) : 0;
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), hours, minutes, seconds, 0);
  }

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

export function admissionDeadlineFromStart(startDate: Date): Date {
  const deadline = startOfDay(startDate);
  deadline.setDate(deadline.getDate() - 1);
  deadline.setHours(12, 0, 0, 0);
  return deadline;
}

function isOnOrBeforeDeadline(deadline?: Date | null): boolean {
  if (!deadline) return false;
  return startOfDay(new Date()).getTime() <= startOfDay(deadline).getTime();
}

export function deriveBatchStatus(
  startDate?: Date,
  endDate?: Date,
  currentStatus?: BatchStatus
): BatchStatus {
  if (currentStatus && CANCELLED.includes(currentStatus)) {
    return 'CANCELLED';
  }

  const today = startOfDay(new Date());
  const start = startDate ? startOfDay(startDate) : null;
  const end = endDate ? startOfDay(endDate) : null;

  if (end && today.getTime() > end.getTime()) {
    return 'ENDED';
  }
  if (start && today.getTime() >= start.getTime()) {
    return 'STARTED';
  }
  return 'UNDER_REGISTRATION';
}

export async function activateCourseFromBatch(courseId: string, startDate: Date): Promise<void> {
  const deadline = admissionDeadlineFromStart(startDate);
  const admissionOpen = isOnOrBeforeDeadline(deadline);
  await Course.updateOne(
    { _id: courseId, status: { $ne: 'ARCHIVED' } },
    {
      $set: {
        status: admissionOpen ? 'PUBLISHED' : 'CLOSED',
        isPublished: true,
        admissionOpen,
        admissionDeadline: deadline,
      },
    }
  );
}

export async function refreshCourseAdmission(courseId: string): Promise<void> {
  const course = await Course.findById(courseId);
  if (!course || course.status === 'ARCHIVED') {
    return;
  }

  const batches = await Batch.find({
    course: course._id,
    status: { $ne: 'CANCELLED' },
  }).sort({ 'schedule.startDate': 1 });

  if (batches.length === 0) {
    return;
  }

  const registering = batches.filter((batch) => {
    const status = deriveBatchStatus(batch.schedule?.startDate, batch.schedule?.endDate, batch.status);
    return status === 'UNDER_REGISTRATION' || status === 'UPCOMING';
  });

  const nextStart = registering
    .map((batch) => batch.schedule?.startDate)
    .filter((value): value is Date => Boolean(value))
    .sort((a, b) => a.getTime() - b.getTime())[0];

  if (nextStart) {
    await activateCourseFromBatch(String(course._id), nextStart);
    return;
  }

  if (registering.length > 0) {
    return;
  }

  await Course.updateOne(
    { _id: course._id, status: { $ne: 'ARCHIVED' } },
    {
      $set: {
        isPublished: true,
        admissionOpen: false,
        status: course.status === 'DRAFT' ? 'CLOSED' : course.status === 'PUBLISHED' || course.status === 'CLOSED' ? 'CLOSED' : course.status,
      },
    }
  );
}

let lastLifecycleSync = 0;

export async function syncAcademyLifecycle(force = false): Promise<void> {
  if (!force && Date.now() - lastLifecycleSync < 20000) {
    return;
  }

  const batches = await Batch.find();
  const courseIds = new Set<string>();

  for (const batch of batches) {
    let dirty = false;
    if (batch.schedule?.startDate && !batch.schedule.endDate) {
      const fallbackEnd = new Date(batch.schedule.startDate);
      fallbackEnd.setDate(fallbackEnd.getDate() + 56);
      batch.schedule.endDate = fallbackEnd;
      dirty = true;
    }
    const nextStatus = deriveBatchStatus(
      batch.schedule?.startDate,
      batch.schedule?.endDate,
      batch.status
    );
    if (batch.status !== nextStatus) {
      batch.status = nextStatus;
      dirty = true;
    }
    if (dirty) {
      await batch.save();
    }
    courseIds.add(String(batch.course));
  }

  for (const courseId of courseIds) {
    await refreshCourseAdmission(courseId);
  }

  const startOfToday = startOfDay(new Date());
  await Course.updateMany(
    {
      admissionOpen: true,
      admissionDeadline: { $lt: startOfToday },
      status: { $ne: 'ARCHIVED' },
    },
    { $set: { admissionOpen: false, status: 'CLOSED' } }
  );

  lastLifecycleSync = Date.now();
}
