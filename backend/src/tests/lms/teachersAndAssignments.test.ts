import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { Course } from '../../models/Course.model';
import { CourseTeacherAssignment } from '../../models/CourseTeacherAssignment.model';
import { TeacherInvitation } from '../../models/TeacherInvitation.model';
import { TeacherProfile } from '../../models/TeacherProfile.model';
import { User } from '../../models/User.model';
import { apiCall, createTestUser, startTestServer, type TestServer } from './testHelper';

describe('Teachers invite flow, course-assignments & RBAC', () => {
  let server: TestServer;
  let adminToken: string;
  let studentToken: string;
  let courseId: string;
  const userIds: string[] = [];
  const emails: string[] = [];

  before(async () => {
    server = await startTestServer();
    const admin = await createTestUser('admin', 'tch');
    const student = await createTestUser('student', 'tch');
    adminToken = admin.token;
    studentToken = student.token;
    userIds.push(admin.user._id.toString(), student.user._id.toString());

    const course = await Course.create({
      title: `Teacher Assign Course ${Date.now()}`,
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
    await Course.deleteOne({ _id: courseId });
    if (emails.length) await TeacherInvitation.deleteMany({ email: { $in: emails } });
    if (userIds.length) {
      await TeacherProfile.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    await server.close();
    await mongoose.disconnect();
  });

  it('enforces single-use invite flow and admin-only teacher/course assignment APIs', async () => {
    const teacherEmail = `inv_tch_${Date.now()}@test.com`;
    emails.push(teacherEmail);

    const nonAdminInvite = await apiCall(
      server.baseUrl,
      'POST',
      '/api/auth/teachers/invite',
      { name: 'Nope', email: teacherEmail },
      studentToken
    );
    assert.equal(nonAdminInvite.status, 403);

    const invite = await apiCall(
      server.baseUrl,
      'POST',
      '/api/auth/teachers/invite',
      { name: 'Invited Teacher', email: teacherEmail, expertise: ['Node.js'] },
      adminToken
    );
    assert.equal(invite.status, 201);
    const teacherId = invite.json.data.teacher.id;
    const token = invite.json.data.invitationToken;
    userIds.push(teacherId);

    const accept = await apiCall(server.baseUrl, 'POST', '/api/auth/teachers/accept-invite', {
      token,
      name: 'Invited Teacher',
      email: teacherEmail,
      password: 'TeacherPassword123!',
    });
    assert.equal(accept.status, 200);
    assert.equal(accept.json.data.user.role, 'teacher');

    const reuse = await apiCall(server.baseUrl, 'POST', '/api/auth/teachers/accept-invite', {
      token,
      name: 'Invited Teacher',
      email: teacherEmail,
      password: 'AnotherPassword123!',
    });
    assert.equal(reuse.status, 409);

    const assign = await apiCall(
      server.baseUrl,
      'POST',
      '/api/course-assignments',
      { courseId, teacherId },
      adminToken
    );
    assert.equal(assign.status, 201);
    assert.equal(assign.json.data.isActive, true);

    const listForbidden = await apiCall(
      server.baseUrl,
      'GET',
      '/api/teachers',
      undefined,
      accept.json.data.token
    );
    assert.equal(listForbidden.status, 403);
  });
});
