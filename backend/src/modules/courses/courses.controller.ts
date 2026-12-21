import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  archiveCourse,
  closeCourse,
  createCourse,
  createCourseModule,
  createLearningMaterial,
  createLesson,
  deleteCourseModule,
  deleteLearningMaterial,
  deleteLesson,
  getAdminCourseCurriculum,
  getPublicCourseCurriculum,
  listAllCourses,
  listPublicCourses,
  publishCourse,
  reorderCourseModules,
  reorderModuleLessons,
  updateCourse,
  updateCourseModule,
  updateLearningMaterial,
  updateLesson,
} from './courses.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[courses.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function getPublicCourses(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listPublicCourses());
  } catch (error) {
    return handleError(res, error, 'getPublicCourses');
  }
}

export async function getPublicCourseDetail(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getPublicCourseCurriculum(String(req.params.courseId)));
  } catch (error) {
    return handleError(res, error, 'getPublicCourseDetail');
  }
}

export async function getAdminCourseDetail(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getAdminCourseCurriculum(String(req.params.courseId)));
  } catch (error) {
    return handleError(res, error, 'getAdminCourseDetail');
  }
}

export async function getAdminCourses(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listAllCourses());
  } catch (error) {
    return handleError(res, error, 'getAdminCourses');
  }
}

export async function createCourseHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { title, description, category, duration } = req.body ?? {};
    if (!title || !description || !category || !duration) {
      return sendError(
        res,
        400,
        'title, description, category, and duration are required',
        'VALIDATION_ERROR'
      );
    }
    const course = await createCourse(req.body);
    return sendSuccess(res, 201, course);
  } catch (error) {
    return handleError(res, error, 'createCourse');
  }
}

export async function updateCourseHandler(req: Request, res: Response): Promise<Response> {
  try {
    const course = await updateCourse(String(req.params.courseId), req.body ?? {});
    return sendSuccess(res, 200, course);
  } catch (error) {
    return handleError(res, error, 'updateCourse');
  }
}

export async function publishCourseHandler(req: Request, res: Response): Promise<Response> {
  try {
    const admissionOpen =
      typeof req.body?.admissionOpen === 'boolean' ? req.body.admissionOpen : true;
    return sendSuccess(res, 200, await publishCourse(String(req.params.courseId), admissionOpen));
  } catch (error) {
    return handleError(res, error, 'publishCourse');
  }
}

export async function closeCourseHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await closeCourse(String(req.params.courseId)));
  } catch (error) {
    return handleError(res, error, 'closeCourse');
  }
}

export async function archiveCourseHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await archiveCourse(String(req.params.courseId)));
  } catch (error) {
    return handleError(res, error, 'archiveCourse');
  }
}

export async function createModuleHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { title } = req.body ?? {};
    if (!title || typeof title !== 'string') {
      return sendError(res, 400, 'Module title is required', 'VALIDATION_ERROR');
    }
    return sendSuccess(
      res,
      201,
      await createCourseModule(String(req.params.courseId), req.body)
    );
  } catch (error) {
    return handleError(res, error, 'createModule');
  }
}

export async function updateModuleHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateCourseModule(String(req.params.moduleId), req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'updateModule');
  }
}

export async function createLessonHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { title } = req.body ?? {};
    if (!title || typeof title !== 'string') {
      return sendError(res, 400, 'Lesson title is required', 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 201, await createLesson(String(req.params.moduleId), req.body));
  } catch (error) {
    return handleError(res, error, 'createLesson');
  }
}

export async function updateLessonHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateLesson(String(req.params.lessonId), req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'updateLesson');
  }
}

export async function createMaterialHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { title, type, url } = req.body ?? {};
    if (!req.params.lessonId) {
      return sendError(res, 400, 'Select a lesson before adding material', 'VALIDATION_ERROR');
    }
    if (!title || !type || !url) {
      return sendError(res, 400, 'Material title and URL are required', 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 201, await createLearningMaterial(String(req.params.lessonId), req.body));
  } catch (error) {
    return handleError(res, error, 'createMaterial');
  }
}

export async function deleteModuleHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await deleteCourseModule(String(req.params.moduleId)));
  } catch (error) {
    return handleError(res, error, 'deleteModule');
  }
}

export async function deleteLessonHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await deleteLesson(String(req.params.lessonId)));
  } catch (error) {
    return handleError(res, error, 'deleteLesson');
  }
}

export async function deleteMaterialHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await deleteLearningMaterial(String(req.params.materialId)));
  } catch (error) {
    return handleError(res, error, 'deleteMaterial');
  }
}

export async function reorderModulesHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await reorderCourseModules(String(req.params.courseId), req.body?.items)
    );
  } catch (error) {
    return handleError(res, error, 'reorderModules');
  }
}

export async function reorderLessonsHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await reorderModuleLessons(String(req.params.moduleId), req.body?.items)
    );
  } catch (error) {
    return handleError(res, error, 'reorderLessons');
  }
}

export async function updateMaterialHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await updateLearningMaterial(String(req.params.materialId), req.body ?? {})
    );
  } catch (error) {
    return handleError(res, error, 'updateMaterial');
  }
}
