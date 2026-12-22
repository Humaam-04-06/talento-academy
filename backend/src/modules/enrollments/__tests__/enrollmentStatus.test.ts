import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Enrollment } from '../../../models/Enrollment.model';

describe('Enrollment placement boundary', () => {
  it('defaults to pending and cannot become active without explicit activation', () => {
    const enrollment = new Enrollment({ student: '507f1f77bcf86cd799439011', course: '507f191e810c19729de860ea' });
    assert.equal(enrollment.status, 'PENDING');
    assert.equal(enrollment.activatedAt, undefined);
    assert.equal(enrollment.batch, undefined);
  });
});