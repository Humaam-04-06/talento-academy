import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { mapApprovedSources } from '../../rag/sourceMapper';
import { approvedSources, type ApprovedKnowledgeSource } from '../../rag/sources/approvedSources';

const source: ApprovedKnowledgeSource = {
  sourceId: 'test-source',
  title: 'Test source',
  sourceType: 'faq',
  location: { kind: 'file', reference: 'test/source.txt' },
  approval: { approvedBy: 'reviewer', approvedAt: '2026-12-20', evidence: 'ticket-123' },
  owner: 'team',
  version: 'v1',
  contentUpdatedAt: '2026-12-19',
};

let originalSources: ApprovedKnowledgeSource[];

beforeEach(() => {
  originalSources = [...approvedSources];
  approvedSources.splice(0, approvedSources.length, source);
});

afterEach(() => {
  approvedSources.splice(0, approvedSources.length, ...originalSources);
});

test('maps approved sources and preserves required and optional metadata', () => {
  assert.deepEqual(mapApprovedSources(), [{
    sourceId: source.sourceId,
    title: source.title,
    sourceType: source.sourceType,
    locationKind: 'file',
    locationReference: 'test/source.txt',
    approval: { ...source.approval },
    owner: source.owner,
    version: source.version,
    contentUpdatedAt: source.contentUpdatedAt,
  }]);
});

test('omits optional metadata that is absent', () => {
  const { owner: _owner, version: _version, contentUpdatedAt: _updated, ...required } = source;
  approvedSources.splice(0, approvedSources.length, required);
  assert.deepEqual(mapApprovedSources()[0], {
    sourceId: source.sourceId,
    title: source.title,
    sourceType: source.sourceType,
    locationKind: 'file',
    locationReference: 'test/source.txt',
    approval: { ...source.approval },
  });
});

test('excludes malformed registry entries and entries without approval evidence', () => {
  approvedSources.push(
    { ...source, sourceType: 'unknown' } as never,
    { ...source, approval: { ...source.approval, evidence: '' } },
    null as never,
  );
  assert.deepEqual(mapApprovedSources().map(({ sourceId }) => sourceId), [source.sourceId]);
});
