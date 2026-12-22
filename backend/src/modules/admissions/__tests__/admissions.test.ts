import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { AdmissionApplication } from '../../../models/AdmissionApplication.model';
import { Course } from '../../../models/Course.model';
import { Enrollment } from '../../../models/Enrollment.model';
import { StudentProfile } from '../../../models/StudentProfile.model';
import { User } from '../../../models/User.model';
import { apiCall, createTestUser, startTestServer, type TestServer } from '../../../tests/lms/testHelper';

describe('Admissions trimmed validation, status transitions & RBAC', () => {
  let server: TestServer;
  let adminToken: string;
  let studentToken: string;
  let teacherToken: string;
  let openCourseId: string;
  let draftCourseId: string;
  const userIds: string[] = [];
  const courseIds: string[] = [];
  const appIds: string[] = [];

  before(async () => {
    server = await startTestServer();
    const admin = await createTestUser('admin', 'adm');
    const student = await createTestUser('student', 'adm');
    const teacher = await createTestUser('teacher', 'adm');
    adminToken = admin.token;
    studentToken = student.token;
    teacherToken = teacher.token;
    userIds.push(admin.user._id.toString(), student.user._id.toString(), teacher.user._id.toString());

    const openCourse = await Course.create({
      title: `Adm Open ${Date.now()}`,
      description: 'Open for test',
      category: 'Web',
      duration: '8w',
      isPublished: true,
      admissionOpen: true,
      status: 'PUBLISHED',
    });
    const draftCourse = await Course.create({
      title: `Adm Draft ${Date.now()}`,
      description: 'Draft for test',
      category: 'AI',
      duration: '8w',
      isPublished: false,
      admissionOpen: false,
      status: 'DRAFT',
    });
    openCourseId = openCourse._id.toString();
    draftCourseId = draftCourse._id.toString();
    courseIds.push(openCourseId, draftCourseId);
  });

  after(async () => {
    if (appIds.length) {
      await Enrollment.deleteMany({ application: { $in: appIds } });
      await AdmissionApplication.deleteMany({ _id: { $in: appIds } });
    }
    if (userIds.length) {
      await StudentProfile.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    if (courseIds.length) await Course.deleteMany({ _id: { $in: courseIds } });
    await server.close();
    await mongoose.disconnect();
  });

  it('rejects old removed fields with 400', async () => {
    const res = await apiCall(server.baseUrl, 'POST', '/api/admissions', {
      fullName: 'Old Field User',
      mobile: '03001112233',
      email: `adm_old_${Date.now()}@test.com`,
      city: 'Karachi',
      educationLevel: 'bachelors',
      institutionName: 'FAST',
      passingYear: 2025,
      courseId: openCourseId,
      password: 'Password123!',
      confirmPassword: 'Password123!',
      consent: true,
      fatherOrGuardianName: 'Removed',
    });
    assert.equal(res.status, 400);
    assert.match(res.json?.error?.message || '', /fatherOrGuardianName/);
  });

  it('rejects admission against a DRAFT course with 400', async () => {
    const res = await apiCall(server.baseUrl, 'POST', '/api/admissions', {
      fullName: 'Draft Applicant',
      mobile: '03001112233',
      email: `adm_drf_${Date.now()}@test.com`,
      city: 'Lahore',
      educationLevel: 'bachelors',
      institutionName: 'LUMS',
      passingYear: 2025,
      courseId: draftCourseId,
      password: 'Password123!',
      confirmPassword: 'Password123!',
      consent: true,
    });
    assert.equal(res.status, 400);
    assert.equal(res.json?.error?.code, 'COURSE_NOT_OPEN_FOR_ADMISSION');
  });

  it('accepts valid trimmed payload, blocks non-admin status update, keeps enrollment PENDING on approval', async () => {
    const email = `adm_ok_${Date.now()}@test.com`;
    const submitRes = await apiCall(server.baseUrl, 'POST', '/api/admissions', {
      fullName: 'Valid Applicant',
      mobile: '03001112233',
      email,
      city: 'Karachi',
      educationLevel: 'bachelors',
      institutionName: 'NED',
      passingYear: 2024,
      courseId: openCourseId,
      learningGoal: 'Ship fullstack apps',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      consent: true,
    });
    assert.equal(submitRes.status, 201);
    assert.equal(submitRes.json?.data?.status, 'PENDING_REVIEW');
    const appId = submitRes.json.data.id;
    appIds.push(appId);

    const createdUser = await User.findOne({ email }).lean();
    assert.ok(createdUser);
    userIds.push(createdUser._id.toString());

    const forbidden = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/admissions/${appId}/status`,
      { status: 'APPROVED' },
      studentToken
    );
    assert.equal(forbidden.status, 403);

    const approved = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/admissions/${appId}/status`,
      { status: 'APPROVED' },
      adminToken
    );
    assert.equal(approved.status, 200);
    assert.equal(approved.json?.data?.status, 'APPROVED');

    const enrollment = await Enrollment.findOne({
      student: createdUser._id,
      course: openCourseId,
    }).lean();
    assert.equal(enrollment?.status, 'PENDING');
  });

  it('covers PENDING_REVIEW to UNDER_REVIEW and each terminal decision; student and teacher are forbidden', async () => {
    for (const finalStatus of ['APPROVED', 'REJECTED', 'MORE_INFO_REQUIRED']) {
      const email = `adm_transition_${finalStatus.toLowerCase()}_${Date.now()}@test.com`;
      const submission = await apiCall(server.baseUrl, 'POST', '/api/admissions', {
        fullName: 'Transition Applicant', mobile: '03001112233', email, city: 'Karachi',
        educationLevel: 'bachelors', institutionName: 'NED', passingYear: 2024,
        courseId: openCourseId, password: 'Password123!', confirmPassword: 'Password123!', consent: true,
      });
      assert.equal(submission.status, 201);
      const id = submission.json.data.id;
      appIds.push(id);
      const applicationUser = await User.findOne({ email }).lean();
      if (applicationUser) userIds.push(applicationUser._id.toString());
      for (const token of [studentToken, teacherToken]) {
        const denied = await apiCall(server.baseUrl, 'PATCH', `/api/admissions/${id}/status`, { status: 'UNDER_REVIEW' }, token);
        assert.equal(denied.status, 403);
      }
      const reviewed = await apiCall(server.baseUrl, 'PATCH', `/api/admissions/${id}/status`, { status: 'UNDER_REVIEW' }, adminToken);
      assert.equal(reviewed.status, 200);
      assert.equal(reviewed.json.data.status, 'UNDER_REVIEW');
      const decided = await apiCall(server.baseUrl, 'PATCH', `/api/admissions/${id}/status`, { status: finalStatus }, adminToken);
      assert.equal(decided.status, 200);
      assert.equal(decided.json.data.status, finalStatus);
    }
  });
});
