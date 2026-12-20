import type { KnowledgeSourceType } from '../modules/ai/academy-assistant/academyAssistant.types';
import { approvedSources } from './sources/approvedSources';
import type {
  KnowledgeSourceApproval,
  KnowledgeSourceLocationKind,
} from './sources/approvedSources';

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
  return approvedSources.map((source) => ({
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
