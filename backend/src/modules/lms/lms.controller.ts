import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  assignTeacherToCourse,
  createAssignment,
  createBatch,
  createEnrollment,
  getStudentCourseDetail,
  getStudentProfile,
  getTeacherProfile,
  gradeSubmission,
  listAssignmentsForUser,
  listBatches,
  listEnrollments,
  listMyEnrollments,
  listStudents,
  listSubmissions,
  listTeacherBatches,
  listTeacherCourses,
  listTeacherStudents,
  listTeachers,
  submitAssignment,
  updateBatch,
  updateEnrollmentStatus,
  updateStudentProfile,
  updateTeacherProfile,
} from './lms.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[lms.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function getStudents(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listStudents());
  } catch (error) {
    return handleError(res, error, 'getStudents');
  }
}

export async function getMyStudentProfile(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getStudentProfile(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'getMyStudentProfile');
  }
}

export async function patchMyStudentProfile(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateStudentProfile(req.user!.id, req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'patchMyStudentProfile');
  }
}

export async function getMyStudentCourse(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getStudentCourseDetail(req.user!.id, String(req.params.courseId)));
  } catch (error) {
    return handleError(res, error, 'getMyStudentCourse');
  }
}

export async function getTeachers(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listTeachers());
  } catch (error) {
    return handleError(res, error, 'getTeachers');
  }
}

export async function getMyTeacherProfile(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getTeacherProfile(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'getMyTeacherProfile');
  }
}

export async function patchMyTeacherProfile(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateTeacherProfile(req.user!.id, req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'patchMyTeacherProfile');
  }
}

export async function postTeacherAssignment(req: Request, res: Response): Promise<Response> {
  try {
    const { teacherId, courseId, batchId } = req.body ?? {};
    if (!teacherId || !courseId) {
      return sendError(res, 400, 'teacherId and courseId are required', 'VALIDATION_ERROR');
    }
    return sendSuccess(
      res,
      201,
      await assignTeacherToCourse({
        teacherId: String(teacherId),
        courseId: String(courseId),
        batchId: typeof batchId === 'string' ? batchId : undefined,
        assignedBy: req.user!.id,
      })
    );
  } catch (error) {
    return handleError(res, error, 'postTeacherAssignment');
  }
}

export async function getMyTeacherCourses(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listTeacherCourses(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'getMyTeacherCourses');
  }
}

export async function getMyTeacherBatches(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listTeacherBatches(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'getMyTeacherBatches');
  }
}

export async function getMyTeacherStudents(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listTeacherStudents(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'getMyTeacherStudents');
  }
}

export async function getBatches(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listBatches());
  } catch (error) {
    return handleError(res, error, 'getBatches');
  }
}

export async function postBatch(req: Request, res: Response): Promise<Response> {
  try {
    const { courseId, name, startDate, endDate } = req.body ?? {};
    if (!courseId || !name || !startDate || !endDate) {
      return sendError(res, 400, 'courseId, name, startDate, and endDate are required', 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 201, await createBatch(req.body));
  } catch (error) {
    return handleError(res, error, 'postBatch');
  }
}

export async function patchBatch(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateBatch(String(req.params.batchId), req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'patchBatch');
  }
}

export async function getEnrollments(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listEnrollments());
  } catch (error) {
    return handleError(res, error, 'getEnrollments');
  }
}

export async function postEnrollment(req: Request, res: Response): Promise<Response> {
  try {
    const { studentId, courseId } = req.body ?? {};
    if (!studentId || !courseId) {
      return sendError(res, 400, 'studentId and courseId are required', 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 201, await createEnrollment(req.body));
  } catch (error) {
    return handleError(res, error, 'postEnrollment');
  }
}

export async function patchEnrollment(req: Request, res: Response): Promise<Response> {
  try {
    const status = req.body?.status;
    if (!['PENDING', 'ACTIVE', 'COMPLETED', 'DROPPED', 'SUSPENDED'].includes(status)) {
      return sendError(res, 400, 'A valid enrollment status is required', 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 200, await updateEnrollmentStatus(String(req.params.enrollmentId), status, req.user!.id));
  } catch (error) {
    return handleError(res, error, 'patchEnrollment');
  }
}

export async function getMyEnrollments(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listMyEnrollments(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'getMyEnrollments');
  }
}

export async function getAssignments(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listAssignmentsForUser(req.user!));
  } catch (error) {
    return handleError(res, error, 'getAssignments');
  }
}

export async function postAssignment(req: Request, res: Response): Promise<Response> {
  try {
    const { courseId, batchId, title, instructions } = req.body ?? {};
    if (!courseId || !batchId || !title || !instructions) {
      return sendError(res, 400, 'courseId, batchId, title, and instructions are required', 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 201, await createAssignment(req.user!.id, req.body));
  } catch (error) {
    return handleError(res, error, 'postAssignment');
  }
}

export async function getAssignmentSubmissions(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listSubmissions(String(req.params.assignmentId), req.user!));
  } catch (error) {
    return handleError(res, error, 'getAssignmentSubmissions');
  }
}

export async function postAssignmentSubmission(req: Request, res: Response): Promise<Response> {
  try {
    const content = typeof req.body?.content === 'string' ? req.body.content : '';
    if (content.trim().length < 2) {
      return sendError(res, 400, 'Submission content is required', 'VALIDATION_ERROR');
    }
    return sendSuccess(
      res,
      201,
      await submitAssignment(req.user!.id, String(req.params.assignmentId), {
        content,
        fileUrl: typeof req.body?.fileUrl === 'string' ? req.body.fileUrl : undefined,
      })
    );
  } catch (error) {
    return handleError(res, error, 'postAssignmentSubmission');
  }
}

export async function patchSubmissionGrade(req: Request, res: Response): Promise<Response> {
  try {
    const score = Number(req.body?.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      return sendError(res, 400, 'score must be a number between 0 and 100', 'VALIDATION_ERROR');
    }
    return sendSuccess(
      res,
      200,
      await gradeSubmission(req.user!.id, String(req.params.submissionId), {
        score,
        feedback: typeof req.body?.feedback === 'string' ? req.body.feedback : undefined,
      })
    );
  } catch (error) {
    return handleError(res, error, 'patchSubmissionGrade');
  }
}
