import mongoose from 'mongoose';
import { uploadProfilePicture } from '../../integrations/cloudinary.client';
import { Course, CourseLevel, CourseStatus } from '../../models/Course.model';
import { CourseModule } from '../../models/CourseModule.model';
import { LearningMaterial, MaterialType } from '../../models/LearningMaterial.model';
import { Lesson } from '../../models/Lesson.model';
import { AppError } from '../../utils/apiResponse';
import { syncAcademyLifecycle } from '../../utils/academyLifecycle';

function ensureValidObjectId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, 'VALIDATION_ERROR');
  }
}

export async function listPublicCourses() {
  await syncAcademyLifecycle();
  return Course.find({
    isPublished: true,
    admissionOpen: true,
    status: 'PUBLISHED',
  }).sort({ createdAt: -1 });
}

export async function getPublicCourseCurriculum(courseId: string) {
  ensureValidObjectId(courseId, 'course');
  await syncAcademyLifecycle();
  const course = await Course.findOne({
    _id: courseId,
    isPublished: true,
    admissionOpen: true,
    status: 'PUBLISHED',
  });
  if (!course) {
    throw new AppError('Published course not found', 404, 'COURSE_NOT_FOUND');
  }

  const modules = await CourseModule.find({ course: course._id, isPublished: true }).sort({
    sortOrder: 1,
  });
  const moduleIds = modules.map((mod) => mod._id);
  const lessons = await Lesson.find({
    course: course._id,
    module: { $in: moduleIds },
    isPublished: true,
  }).sort({ sortOrder: 1 });
  const lessonIds = lessons.map((lesson) => lesson._id);
  const materials = await LearningMaterial.find({
    course: course._id,
    lesson: { $in: lessonIds },
  }).sort({ createdAt: 1 });

  return { course, modules, lessons, materials };
}

export async function listAllCourses() {
  await syncAcademyLifecycle();
  return Course.find({ status: { $ne: 'ARCHIVED' } }).sort({ createdAt: -1 });
}

export async function getAdminCourseCurriculum(courseId: string) {
  ensureValidObjectId(courseId, 'course');
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  const modules = await CourseModule.find({ course: course._id }).sort({
    sortOrder: 1,
  });
  const moduleIds = modules.map((mod) => mod._id);
  const lessons = await Lesson.find({
    course: course._id,
    module: { $in: moduleIds },
    isPublished: true,
  }).sort({ sortOrder: 1 });
  const lessonIds = lessons.map((lesson) => lesson._id);
  const materials = await LearningMaterial.find({
    course: course._id,
    lesson: { $in: lessonIds },
  }).sort({ createdAt: 1 });

  return { course, modules, lessons, materials };
}

export async function deleteCourseModule(moduleId: string) {
  ensureValidObjectId(moduleId, 'module');
  const mod = await CourseModule.findById(moduleId);
  if (!mod) {
    throw new AppError('Course module not found', 404, 'MODULE_NOT_FOUND');
  }
  const lessons = await Lesson.find({ module: mod._id }).select('_id');
  const lessonIds = lessons.map((lesson) => lesson._id);
  await LearningMaterial.deleteMany({ lesson: { $in: lessonIds } });
  await Lesson.deleteMany({ module: mod._id });
  await mod.deleteOne();
  const remaining = await CourseModule.find({ course: mod.course }).sort({ sortOrder: 1, createdAt: 1 });
  await Promise.all(remaining.map((item, index) => CourseModule.updateOne({ _id: item._id }, { $set: { sortOrder: index + 1 } })));
  return { id: moduleId };
}

export async function deleteLesson(lessonId: string) {
  ensureValidObjectId(lessonId, 'lesson');
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    throw new AppError('Lesson not found', 404, 'LESSON_NOT_FOUND');
  }
  await LearningMaterial.deleteMany({ lesson: lesson._id });
  await lesson.deleteOne();
  return { id: lessonId };
}

export async function deleteLearningMaterial(materialId: string) {
  ensureValidObjectId(materialId, 'material');
  const material = await LearningMaterial.findByIdAndDelete(materialId);
  if (!material) {
    throw new AppError('Learning material not found', 404, 'MATERIAL_NOT_FOUND');
  }
  return { id: materialId };
}

async function resolveThumbnail(thumbnail?: string): Promise<string> {
  const value = thumbnail?.trim() ?? '';
  if (!value) {
    return '';
  }
  if (value.startsWith('data:image/')) {
    try {
      return await uploadProfilePicture(value, 'talento-academy/courses');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload course thumbnail';
      throw new AppError(message, 502, 'COURSE_THUMBNAIL_UPLOAD_FAILED');
    }
  }
  return value;
}

export async function createCourse(input: {
  title: string;
  slug?: string;
  description: string;
  category: string;
  level?: CourseLevel;
  duration: string;
  thumbnail?: string;
  outcomes?: string[];
  prerequisites?: string[];
  isPublished?: boolean;
  admissionOpen?: boolean;
  status?: CourseStatus;
}) {
  return Course.create({
    title: input.title.trim(),
    slug: input.slug?.trim().toLowerCase() || undefined,
    description: input.description.trim(),
    category: input.category.trim(),
    level: input.level ?? 'beginner',
    duration: input.duration.trim(),
    thumbnail: await resolveThumbnail(input.thumbnail),
    outcomes: input.outcomes ?? [],
    prerequisites: input.prerequisites ?? [],
    isPublished: input.isPublished ?? false,
    admissionOpen: input.admissionOpen ?? false,
    status: input.status ?? 'DRAFT',
  });
}

export async function updateCourse(courseId: string, updates: Record<string, unknown>) {
  ensureValidObjectId(courseId, 'course');
  const nextUpdates = { ...updates };
  if (typeof nextUpdates.thumbnail === 'string') {
    nextUpdates.thumbnail = await resolveThumbnail(nextUpdates.thumbnail);
  }
  const course = await Course.findByIdAndUpdate(courseId, { $set: nextUpdates }, { new: true, runValidators: true });
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }
  return course;
}

export async function publishCourse(courseId: string, admissionOpen = true) {
  return updateCourse(courseId, {
    status: 'PUBLISHED',
    isPublished: true,
    admissionOpen,
  });
}

export async function closeCourse(courseId: string) {
  return updateCourse(courseId, {
    status: 'CLOSED',
    admissionOpen: false,
  });
}

export async function archiveCourse(courseId: string) {
  return updateCourse(courseId, {
    status: 'ARCHIVED',
    isPublished: false,
    admissionOpen: false,
  });
}

export async function createCourseModule(
  courseId: string,
  input: { title: string; description?: string; sortOrder?: number; isPublished?: boolean }
) {
  ensureValidObjectId(courseId, 'course');
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  const existingCount = await CourseModule.countDocuments({ course: course._id });
  return CourseModule.create({
    course: course._id,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    sortOrder: existingCount + 1,
    isPublished: input.isPublished ?? true,
  });
}

export async function updateCourseModule(moduleId: string, updates: Record<string, unknown>) {
  ensureValidObjectId(moduleId, 'module');
  const mod = await CourseModule.findByIdAndUpdate(
    moduleId,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!mod) {
    throw new AppError('Course module not found', 404, 'MODULE_NOT_FOUND');
  }
  return mod;
}

export async function createLesson(
  moduleId: string,
  input: {
    title: string;
    content?: string;
    durationMinutes?: number;
    sortOrder?: number;
    isPublished?: boolean;
  }
) {
  ensureValidObjectId(moduleId, 'module');
  const mod = await CourseModule.findById(moduleId);
  if (!mod) {
    throw new AppError('Course module not found', 404, 'MODULE_NOT_FOUND');
  }

  return Lesson.create({
    course: mod.course,
    module: mod._id,
    title: input.title.trim(),
    content: input.content?.trim() ?? '',
    durationMinutes: typeof input.durationMinutes === 'number' ? input.durationMinutes : 0,
    sortOrder: typeof input.sortOrder === 'number' ? input.sortOrder : 0,
    isPublished: input.isPublished ?? false,
  });
}

export async function updateLesson(lessonId: string, updates: Record<string, unknown>) {
  ensureValidObjectId(lessonId, 'lesson');
  const lesson = await Lesson.findByIdAndUpdate(
    lessonId,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!lesson) {
    throw new AppError('Lesson not found', 404, 'LESSON_NOT_FOUND');
  }
  return lesson;
}

export async function createLearningMaterial(
  lessonId: string,
  input: { title: string; type: MaterialType; url: string; fileKey?: string }
) {
  if (!lessonId) {
    throw new AppError('Select a lesson before adding material', 400, 'VALIDATION_ERROR');
  }
  ensureValidObjectId(lessonId, 'lesson');
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    throw new AppError('Lesson not found', 404, 'LESSON_NOT_FOUND');
  }

  return LearningMaterial.create({
    course: lesson.course,
    module: lesson.module,
    lesson: lesson._id,
    title: input.title.trim(),
    type: input.type,
    url: input.url.trim(),
    fileKey: input.fileKey?.trim() || undefined,
  });
}

export async function reorderCourseModules(
  courseId: string,
  items: Array<{ id: string; sortOrder: number }>
) {
  ensureValidObjectId(courseId, 'course');
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('items array is required for reordering', 400, 'VALIDATION_ERROR');
  }
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  for (const item of items) {
    ensureValidObjectId(item.id, 'module');
    if (typeof item.sortOrder !== 'number' || item.sortOrder < 0) {
      throw new AppError('Each item must have a non-negative numeric sortOrder', 400, 'VALIDATION_ERROR');
    }
  }

  await CourseModule.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.id, course: course._id },
        update: { $set: { sortOrder: item.sortOrder } },
      },
    }))
  );

  return CourseModule.find({ course: course._id }).sort({ sortOrder: 1 });
}

export async function reorderModuleLessons(
  moduleId: string,
  items: Array<{ id: string; sortOrder: number }>
) {
  ensureValidObjectId(moduleId, 'module');
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('items array is required for reordering', 400, 'VALIDATION_ERROR');
  }
  const mod = await CourseModule.findById(moduleId);
  if (!mod) {
    throw new AppError('Course module not found', 404, 'MODULE_NOT_FOUND');
  }

  for (const item of items) {
    ensureValidObjectId(item.id, 'lesson');
    if (typeof item.sortOrder !== 'number' || item.sortOrder < 0) {
      throw new AppError('Each item must have a non-negative numeric sortOrder', 400, 'VALIDATION_ERROR');
    }
  }

  await Lesson.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.id, module: mod._id },
        update: { $set: { sortOrder: item.sortOrder } },
      },
    }))
  );

  return Lesson.find({ module: mod._id }).sort({ sortOrder: 1 });
}

export async function updateLearningMaterial(materialId: string, updates: Record<string, unknown>) {
  ensureValidObjectId(materialId, 'material');
  const material = await LearningMaterial.findByIdAndUpdate(
    materialId,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!material) {
    throw new AppError('Learning material not found', 404, 'MATERIAL_NOT_FOUND');
  }
  return material;
}
