import { Batch, type BatchStatus } from '../models/Batch.model';
import { Course } from '../models/Course.model';

const CANCELLED: BatchStatus[] = ['CANCELLED'];

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

export function admissionDeadlineFromStart(startDate: Date): Date {
  const deadline = startOfDay(startDate);
  deadline.setDate(deadline.getDate() - 1);
  deadline.setHours(23, 59, 59, 999);
  return deadline;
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
  const admissionOpen = new Date().getTime() <= deadline.getTime();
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
  if (!course || course.status === 'ARCHIVED' || course.status === 'DRAFT') {
    return;
  }

  const batches = await Batch.find({
    course: course._id,
    status: { $ne: 'CANCELLED' },
  }).sort({ 'schedule.startDate': 1 });

  const registering = batches.filter(
    (batch) => batch.status === 'UNDER_REGISTRATION' || batch.status === 'UPCOMING'
  );
  if (registering.length > 0) {
    const startDate = registering[0].schedule?.startDate;
    if (startDate) {
      await activateCourseFromBatch(String(course._id), startDate);
      return;
    }
  }

  if (batches.length > 0) {
    await Course.updateOne(
      { _id: course._id },
      {
        $set: {
          isPublished: true,
          admissionOpen: false,
          status:
            course.status === 'PUBLISHED' || course.status === 'CLOSED'
              ? 'CLOSED'
              : course.status,
        },
      }
    );
  }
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

  const now = new Date();
  await Course.updateMany(
    {
      admissionOpen: true,
      admissionDeadline: { $lt: now },
      status: { $ne: 'ARCHIVED' },
    },
    { $set: { admissionOpen: false, status: 'CLOSED' } }
  );

  lastLifecycleSync = Date.now();
}
