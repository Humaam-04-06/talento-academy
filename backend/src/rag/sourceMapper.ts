import type { KnowledgeSourceType } from '../modules/ai/academy-assistant/academyAssistant.types';
import { approvedSources } from './sources/approvedSources';
import type {
  ApprovedKnowledgeSource,
  KnowledgeSourceApproval,
  KnowledgeSourceLocationKind,
} from './sources/approvedSources';

const sourceTypes: readonly KnowledgeSourceType[] = [
  'course',
  'workshop',
  'mentor',
  'faq',
  'policy',
  'page',
];
const locationKinds: readonly KnowledgeSourceLocationKind[] = ['url', 'file', 'database'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOptionalNonEmptyString(value: unknown): value is string | undefined {
  return value === undefined || isNonEmptyString(value);
}

function isApprovedSource(value: unknown): value is ApprovedKnowledgeSource {
  if (!isRecord(value) || !isRecord(value.location) || !isRecord(value.approval)) return false;

  return (
    isNonEmptyString(value.sourceId) &&
    isNonEmptyString(value.title) &&
    typeof value.sourceType === 'string' &&
    sourceTypes.includes(value.sourceType as KnowledgeSourceType) &&
    typeof value.location.kind === 'string' &&
    locationKinds.includes(value.location.kind as KnowledgeSourceLocationKind) &&
    isNonEmptyString(value.location.reference) &&
    isNonEmptyString(value.approval.approvedBy) &&
    isNonEmptyString(value.approval.approvedAt) &&
    isNonEmptyString(value.approval.evidence) &&
    isOptionalNonEmptyString(value.owner) &&
    isOptionalNonEmptyString(value.version) &&
    isOptionalNonEmptyString(value.contentUpdatedAt)
  );
}

export interface NormalizedKnowledgeSource {
  sourceId: string;
  title: string;
  sourceType: KnowledgeSourceType;
  locationKind: KnowledgeSourceLocationKind;
  locationReference: string;
  approval: KnowledgeSourceApproval;
  owner?: string;
  version?: string;
  contentUpdatedAt?: string;
}

export function mapApprovedSources(): NormalizedKnowledgeSource[] {
  return approvedSources.filter(isApprovedSource).map((source) => ({
    sourceId: source.sourceId,
    title: source.title,
    sourceType: source.sourceType,
    locationKind: source.location.kind,
    locationReference: source.location.reference,
    approval: { ...source.approval },
    ...(source.owner === undefined ? {} : { owner: source.owner }),
    ...(source.version === undefined ? {} : { version: source.version }),
    ...(source.contentUpdatedAt === undefined
      ? {}
      : { contentUpdatedAt: source.contentUpdatedAt }),
  }));
}
