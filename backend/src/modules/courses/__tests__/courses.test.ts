import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { Course } from '../../../models/Course.model';
import { CourseModule } from '../../../models/CourseModule.model';
import { Lesson } from '../../../models/Lesson.model';
import { User } from '../../../models/User.model';
import { apiCall, createTestUser, startTestServer, type TestServer } from '../../../tests/lms/testHelper';

describe('Courses lifecycle, reorder & public filtering', () => {
  let server: TestServer;
  let adminToken: string;
  let studentToken: string;
  const userIds: string[] = [];
  const courseIds: string[] = [];

  before(async () => {
    server = await startTestServer();
    const admin = await createTestUser('admin', 'crs');
    const student = await createTestUser('student', 'crs');
    adminToken = admin.token;
    studentToken = student.token;
    userIds.push(admin.user._id.toString(), student.user._id.toString());
  });

  after(async () => {
    if (courseIds.length) {
      await Lesson.deleteMany({ course: { $in: courseIds } });
      await CourseModule.deleteMany({ course: { $in: courseIds } });
      await Course.deleteMany({ _id: { $in: courseIds } });
    }
    if (userIds.length) await User.deleteMany({ _id: { $in: userIds } });
    await server.close();
    await mongoose.disconnect();
  });

  it('supports DRAFT -> PUBLISHED -> CLOSED -> ARCHIVED, bulk reorder, and published-only public reads', async () => {
    const forbidden = await apiCall(
      server.baseUrl,
      'POST',
      '/api/courses',
      { title: 'Blocked', description: 'D', category: 'Web', duration: '4w' },
      studentToken
    );
    assert.equal(forbidden.status, 403);

    const createRes = await apiCall(
      server.baseUrl,
      'POST',
      '/api/courses',
      {
        title: `Lifecycle Course ${Date.now()}`,
        description: 'Testing lifecycle',
        category: 'Web',
        duration: '10w',
        thumbnail: 'https://example.com/course-thumb.png',
      },
      adminToken
    );
    assert.equal(createRes.status, 201);
    const courseId = createRes.json.data._id;
    assert.equal(createRes.json.data.thumbnail, 'https://example.com/course-thumb.png');
    courseIds.push(courseId);

    const mod1 = await apiCall(
      server.baseUrl,
      'POST',
      `/api/courses/${courseId}/modules`,
      { title: 'Published Mod', sortOrder: 1, isPublished: true },
      adminToken
    );
    const mod2 = await apiCall(
      server.baseUrl,
      'POST',
      `/api/courses/${courseId}/modules`,
      { title: 'Draft Mod', sortOrder: 2, isPublished: false },
      adminToken
    );
    assert.equal(mod1.status, 201);
    assert.equal(mod2.status, 201);

    const reorder = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/courses/${courseId}/modules/reorder`,
      {
        items: [
          { id: mod2.json.data._id, sortOrder: 0 },
          { id: mod1.json.data._id, sortOrder: 1 },
        ],
      },
      adminToken
    );
    assert.equal(reorder.status, 200);
    assert.equal(reorder.json.data[0]._id, mod2.json.data._id);

    const pubRes = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/courses/${courseId}/publish`,
      { admissionOpen: true },
      adminToken
    );
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.json.data.status, 'PUBLISHED');
    const adminRead = await apiCall(server.baseUrl, 'GET', `/api/courses/${courseId}`, undefined, adminToken);
    assert.equal(adminRead.json.data.course.thumbnail, 'https://example.com/course-thumb.png');

    const detail = await apiCall(server.baseUrl, 'GET', `/api/courses/public/${courseId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.json.data.modules.length, 1);
    assert.equal(detail.json.data.modules[0].title, 'Published Mod');
    assert.equal(detail.json.data.course.thumbnail, 'https://example.com/course-thumb.png');

    const closed = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/courses/${courseId}/close`,
      {},
      adminToken
    );
    assert.equal(closed.json.data.status, 'CLOSED');

    const archived = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/courses/${courseId}/archive`,
      {},
      adminToken
    );
    assert.equal(archived.json.data.status, 'ARCHIVED');
  });
});
