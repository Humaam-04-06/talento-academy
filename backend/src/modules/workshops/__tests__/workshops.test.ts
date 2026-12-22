import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { Mentor } from '../../../models/Mentor.model';
import { User } from '../../../models/User.model';
import { Workshop } from '../../../models/Workshop.model';
import { apiCall, createTestUser, startTestServer, type TestServer } from '../../../tests/lms/testHelper';

describe('Workshops Admin CRUD, thumbnail & RBAC', () => {
  let server: TestServer;
  let adminToken: string;
  let studentToken: string;
  let teacherToken: string;
  let mentorId: string;
  const userIds: string[] = [];
  const workshopIds: string[] = [];

  before(async () => {
    server = await startTestServer();
    const admin = await createTestUser('admin', 'wk');
    const student = await createTestUser('student', 'wk');
    const teacher = await createTestUser('teacher', 'wk');
    adminToken = admin.token;
    studentToken = student.token;
    teacherToken = teacher.token;
    userIds.push(admin.user._id.toString(), student.user._id.toString(), teacher.user._id.toString());

    const mentor = await Mentor.create({
      name: `Workshop Mentor ${Date.now()}`,
      bio: 'Mentor bio',
      expertise: ['AI'],
      availability: 'available',
    });
    mentorId = mentor._id.toString();
  });

  after(async () => {
    if (workshopIds.length) await Workshop.deleteMany({ _id: { $in: workshopIds } });
    if (mentorId) await Mentor.deleteOne({ _id: mentorId });
    if (userIds.length) await User.deleteMany({ _id: { $in: userIds } });
    await server.close();
    await mongoose.disconnect();
  });

  it('supports admin CRUD with thumbnail and hides drafts from public GET /api/workshops', async () => {
    const unauth = await apiCall(server.baseUrl, 'POST', '/api/workshops', {});
    assert.equal(unauth.status, 401);

    const forbidden = await apiCall(
      server.baseUrl,
      'POST',
      '/api/workshops',
      {
        title: 'Blocked',
        description: 'No auth',
        schedule: { startDate: new Date().toISOString() },
        mentor: mentorId,
      },
      studentToken
    );
    assert.equal(forbidden.status, 403);

    const created = await apiCall(
      server.baseUrl,
      'POST',
      '/api/workshops',
      {
        title: `Test Workshop ${Date.now()}`,
        description: 'Live session',
        schedule: { startDate: new Date(Date.now() + 86400000).toISOString(), timeSlot: '19:00-21:00' },
        format: 'online',
        mentor: mentorId,
        thumbnail: 'https://example.com/workshop-thumb.png',
        isPublished: false,
      },
      adminToken
    );
    assert.equal(created.status, 201);
    const id = created.json.data._id;
    workshopIds.push(id);
    assert.equal(created.json.data.thumbnail, 'https://example.com/workshop-thumb.png');

    for (const [method, path, body] of [
      ['GET', '/api/workshops/admin', undefined],
      ['GET', `/api/workshops/${id}`, undefined],
      ['POST', '/api/workshops', { title: 'No', description: 'No', schedule: { startDate: new Date().toISOString() }, mentor: mentorId }],
      ['PATCH', `/api/workshops/${id}`, { title: 'No' }],
      ['PATCH', `/api/workshops/${id}/publish`, { isPublished: true }],
      ['PATCH', `/api/workshops/${id}/close`, {}],
      ['PATCH', `/api/workshops/${id}/archive`, {}],
      ['DELETE', `/api/workshops/${id}`, undefined],
    ] as const) {
      const forbiddenByStudent = await apiCall(server.baseUrl, method, path, body, studentToken);
      assert.equal(forbiddenByStudent.status, 403, `student ${method} ${path}`);
      const forbiddenByTeacher = await apiCall(server.baseUrl, method, path, body, teacherToken);
      assert.equal(forbiddenByTeacher.status, 403, `teacher ${method} ${path}`);
    }
    assert.equal(created.json.data.status, 'DRAFT');

    // Draft hidden from public list
    const pubBefore = await apiCall(server.baseUrl, 'GET', '/api/workshops/public');
    assert.equal(pubBefore.status, 200);
    assert.ok(!pubBefore.json.data.some((w: { _id: string }) => w._id === id));

    // Visible to admin list
    const adminList = await apiCall(server.baseUrl, 'GET', '/api/workshops/admin', undefined, adminToken);
    assert.equal(adminList.status, 200);
    assert.ok(adminList.json.data.some((w: { _id: string }) => w._id === id));

    // Publish -> visible publicly
    const pub = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/workshops/${id}/publish`,
      { isPublished: true },
      adminToken
    );
    assert.equal(pub.status, 200);
    assert.equal(pub.json.data.isPublished, true);

    const pubAfter = await apiCall(server.baseUrl, 'GET', '/api/workshops/public');
    assert.ok(pubAfter.json.data.some((w: { _id: string }) => w._id === id));
    assert.equal(pub.json.data.status, 'PUBLISHED');

    // Update thumbnail
    const upd = await apiCall(
      server.baseUrl,
      'PATCH',
      `/api/workshops/${id}`,
      { thumbnail: 'https://example.com/workshop-thumb-v2.png' },
      adminToken
    );
    assert.equal(upd.status, 200);
    assert.equal(upd.json.data.thumbnail, 'https://example.com/workshop-thumb-v2.png');

    const closed = await apiCall(server.baseUrl, 'PATCH', `/api/workshops/${id}/close`, {}, adminToken);
    assert.equal(closed.json.data.status, 'CLOSED');
    const archived = await apiCall(server.baseUrl, 'PATCH', `/api/workshops/${id}/archive`, {}, adminToken);
    assert.equal(archived.json.data.status, 'ARCHIVED');

    // Delete
    const del = await apiCall(server.baseUrl, 'DELETE', `/api/workshops/${id}`, undefined, adminToken);
    assert.equal(del.status, 200);
  });
});
