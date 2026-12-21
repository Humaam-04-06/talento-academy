import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  archiveCourseHandler,
  closeCourseHandler,
  createCourseHandler,
  createLessonHandler,
  createMaterialHandler,
  createModuleHandler,
  deleteLessonHandler,
  deleteMaterialHandler,
  deleteModuleHandler,
  getAdminCourseDetail,
  getAdminCourses,
  getPublicCourseDetail,
  getPublicCourses,
  publishCourseHandler,
  reorderLessonsHandler,
  reorderModulesHandler,
  updateCourseHandler,
  updateLessonHandler,
  updateMaterialHandler,
  updateModuleHandler,
} from './courses.controller';

const router = Router();

// Public read endpoints (published & admission-open only)
router.get('/public', getPublicCourses);
router.get('/public/:courseId', getPublicCourseDetail);

// Admin-only Course CRUD
router.get('/', authenticate, authorizeRole('admin'), getAdminCourses);
router.post('/', authenticate, authorizeRole('admin'), createCourseHandler);
router.get('/:courseId', authenticate, authorizeRole('admin'), getAdminCourseDetail);
router.patch('/:courseId', authenticate, authorizeRole('admin'), updateCourseHandler);
router.patch('/:courseId/publish', authenticate, authorizeRole('admin'), publishCourseHandler);
router.patch('/:courseId/close', authenticate, authorizeRole('admin'), closeCourseHandler);
router.patch('/:courseId/archive', authenticate, authorizeRole('admin'), archiveCourseHandler);

// Admin-only Module CRUD
router.patch('/:courseId/modules/reorder', authenticate, authorizeRole('admin'), reorderModulesHandler);
router.post('/:courseId/modules', authenticate, authorizeRole('admin'), createModuleHandler);
router.patch('/modules/:moduleId', authenticate, authorizeRole('admin'), updateModuleHandler);
router.delete('/modules/:moduleId', authenticate, authorizeRole('admin'), deleteModuleHandler);

// Admin-only Lesson CRUD
router.patch('/modules/:moduleId/lessons/reorder', authenticate, authorizeRole('admin'), reorderLessonsHandler);
router.post('/modules/:moduleId/lessons', authenticate, authorizeRole('admin'), createLessonHandler);
router.patch('/lessons/:lessonId', authenticate, authorizeRole('admin'), updateLessonHandler);
router.delete('/lessons/:lessonId', authenticate, authorizeRole('admin'), deleteLessonHandler);

// Admin-only LearningMaterial CRUD
router.post('/lessons/:lessonId/materials', authenticate, authorizeRole('admin'), createMaterialHandler);
router.patch('/materials/:materialId', authenticate, authorizeRole('admin'), updateMaterialHandler);
router.delete('/materials/:materialId', authenticate, authorizeRole('admin'), deleteMaterialHandler);

export default router;
