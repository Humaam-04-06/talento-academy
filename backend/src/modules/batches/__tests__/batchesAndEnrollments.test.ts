import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { AdmissionApplication } from '../../../models/AdmissionApplication.model';
import { Batch } from '../../../models/Batch.model';
import { Course } from '../../../models/Course.model';
import { CourseTeacherAssignment } from '../../../models/CourseTeacherAssignment.model';
import { Enrollment } from '../../../models/Enrollment.model';
import { StudentProfile } from '../../../models/StudentProfile.model';
import { User } from '../../../models/User.model';
import { apiCall, createTestUser, startTestServer, type TestServer } from '../../../tests/lms/testHelper';

describe('Batches & Enrollments placement lifecycle and RBAC', () => {
  let server: TestServer;
  let adminToken: string;
  let studentId: string;
  let studentToken: string;
  let teacherId: string;
  let courseId: string;
  const userIds: string[] = [];

  before(async () => {
    server = await startTestServer();
    const admin = await createTestUser('admin', 'be');
    const student = await createTestUser('student', 'be');
    const teacher = await createTestUser('teacher', 'be');
    adminToken = admin.token;
    studentId = student.user._id.toString();
    studentToken = student.token;
    teacherId = teacher.user._id.toString();
    userIds.push(admin.user._id.toString(), studentId, teacherId);

    const course = await Course.create({
      title: `Batch Enroll Course ${Date.now()}`,
      description: 'Desc',
      category: 'Web',
      duration: '8w',
      status: 'PUBLISHED',
      isPublished: true,
      admissionOpen: true,
    });
    courseId = course._id.toString();
  });

  after(async () => {
    await CourseTeacherAssignment.deleteMany({ course: courseId });
    await Enrollment.deleteMany({ course: courseId });
    await AdmissionApplication.deleteMany({ course: courseId });
    await Batch.deleteMany({ course: courseId });
    await Course.deleteOne({ _id: courseId });
    await StudentProfile.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
    await server.close();
    await mongoose.disconnect();
  });

  it('activates enrollment only when admin places an APPROVED student into a batch', async () => {
    const batchForbidden = await apiCall(
      server.baseUrl,
      'POST',
      '/api/batches',
      { courseId, name: 'NoAuth' },
      studentToken
    );
    assert.equal(batchForbidden.status, 403);

    const batchRes = await apiCall(
      server.baseUrl,
      'POST',
      '/api/batches',
      {
        courseId,
        name: `Cohort ${Date.now()}`,
        teacherIds: [teacherId],
        status: 'ACTIVE',
        startDate: '2027-03-01',
        endDate: '2027-06-01',
        timeSlot: '6:00 PM - 8:00 PM',
        days: ['Mon', 'Wed'],
      },
      adminToken
    );
    assert.equal(batchRes.status, 201);
    const batchId = batchRes.json.data._id;

    // Cannot place student without an APPROVED application
    const beforeApproval = await apiCall(
      server.baseUrl,
      'POST',
      '/api/enrollments',
      { studentId, courseId, batchId },
      adminToken
    );
    assert.equal(beforeApproval.status, 400);
    assert.equal(beforeApproval.json?.error?.code, 'ADMISSION_NOT_APPROVED');

    // Create APPROVED application
    const appDoc = await AdmissionApplication.create({
      applicationId: `TA-TEST-BE-${Date.now()}`,
      user: studentId,
      course: courseId,
      applicantSnapshot: {
        fullName: 'Batch Student',
        mobile: '03001234567',
        email: `bs_${Date.now()}@test.com`,
        city: 'Karachi',
        educationLevel: 'bachelors',
        institutionName: 'FAST',
        passingYear: 2025,
        consent: true,
      },
      status: 'APPROVED',
    });

    const placeForbidden = await apiCall(
      server.baseUrl,
      'POST',
      '/api/enrollments',
      { studentId, courseId, batchId, applicationId: appDoc._id.toString() },
      studentToken
    );
    assert.equal(placeForbidden.status, 403);

    const placed = await apiCall(
      server.baseUrl,
      'POST',
      '/api/enrollments',
      { studentId, courseId, batchId, applicationId: appDoc._id.toString() },
      adminToken
    );
    assert.equal(placed.status, 201);
    assert.equal(placed.json.data.status, 'ACTIVE');
  });
});
