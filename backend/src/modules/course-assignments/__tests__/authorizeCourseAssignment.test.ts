import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Course } from '../../../models/Course.model';
import { CourseTeacherAssignment } from '../../../models/CourseTeacherAssignment.model';
import { User } from '../../../models/User.model';
import { authorizeCourseAssignment } from '../../../middleware/authorizeCourseAssignment';
import { connectTestDb, createTestUser } from '../../../tests/lms/testHelper';

describe('Course assignment authorization', () => {
  let teacherId = '';
  let courseId = '';
  before(async () => {
    await connectTestDb();
    const teacher = await createTestUser('teacher', 'authz'); teacherId = teacher.user.id;
    const course = await Course.create({ title: `Assignment ${Date.now()}`, description: 'D', category: 'T', duration: '1w' }); courseId = course.id;
  });
  after(async () => { await CourseTeacherAssignment.deleteMany({ course: courseId }); await Course.deleteOne({ _id: courseId }); await User.deleteOne({ _id: teacherId }); await mongoose.disconnect(); });
  it('rejects an unassigned teacher with COURSE_ASSIGNMENT_FORBIDDEN', async () => {
    let nextCalled = false; let statusCode = 0; let body: any;
    const res = { status(code: number) { statusCode = code; return this; }, json(value: any) { body = value; return this; } } as Response;
    const req = { user: { id: teacherId, role: 'teacher' }, params: { courseId }, body: {} } as unknown as Request;
    await authorizeCourseAssignment(req, res, (() => { nextCalled = true; }) as NextFunction);
    assert.equal(nextCalled, false); assert.equal(statusCode, 403); assert.equal(body.error.code, 'COURSE_ASSIGNMENT_FORBIDDEN');
  });
});