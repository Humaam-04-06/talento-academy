import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { Inquiry } from '../../../models/Inquiry.model';
import { User } from '../../../models/User.model';
import { apiCall, createTestUser, startTestServer, type TestServer } from '../../../tests/lms/testHelper';

describe('Inquiries security & submission', () => {
  let server: TestServer;
  let adminToken: string;
  let studentToken: string;
  const userIds: string[] = [];
  const inquiryIds: string[] = [];

  before(async () => {
    server = await startTestServer();
    const admin = await createTestUser('admin', 'inq');
    const student = await createTestUser('student', 'inq');
    adminToken = admin.token;
    studentToken = student.token;
    userIds.push(admin.user._id.toString(), student.user._id.toString());
  });

  after(async () => {
    if (inquiryIds.length) await Inquiry.deleteMany({ _id: { $in: inquiryIds } });
    if (userIds.length) await User.deleteMany({ _id: { $in: userIds } });
    await server.close();
    await mongoose.disconnect();
  });

  it('allows public POST /api/inquiries', async () => {
    const res = await apiCall(server.baseUrl, 'POST', '/api/inquiries', {
      studentName: 'Inquiry Visitor',
      studentEmail: `visitor_${Date.now()}@test.com`,
      learningGoal: 'Learn backend development',
      consent: true,
    });
    assert.equal(res.status, 201);
    assert.equal(res.json?.success, true);
    if (res.json?.data?._id) inquiryIds.push(res.json.data._id);
  });

  it('rejects unauthenticated GET /api/inquiries with 401', async () => {
    const res = await apiCall(server.baseUrl, 'GET', '/api/inquiries');
    assert.equal(res.status, 401);
  });

  it('rejects non-admin GET /api/inquiries with 403', async () => {
    const res = await apiCall(server.baseUrl, 'GET', '/api/inquiries', undefined, studentToken);
    assert.equal(res.status, 403);
  });

  it('allows admin GET /api/inquiries with 200', async () => {
    const res = await apiCall(server.baseUrl, 'GET', '/api/inquiries', undefined, adminToken);
    assert.equal(res.status, 200);
    assert.equal(res.json?.success, true);
    assert.ok(Array.isArray(res.json?.data));
  });
});
