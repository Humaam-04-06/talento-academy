import type { KnowledgeSourceType } from '../../modules/ai/academy-assistant/academyAssistant.types';

export type KnowledgeSourceLocationKind = 'url' | 'file' | 'database';

export interface KnowledgeSourceLocation {
  kind: KnowledgeSourceLocationKind;
  reference: string;
}

export interface KnowledgeSourceApproval {
  approvedBy: string;
  approvedAt: string;
  evidence: string;
}

export interface ApprovedKnowledgeSource {
  sourceId: string;
  title: string;
  sourceType: KnowledgeSourceType;
  location: KnowledgeSourceLocation;
  approval: KnowledgeSourceApproval;
  owner?: string;
  version?: string;
  contentUpdatedAt?: string;
}

export const approvedSources: ApprovedKnowledgeSource[] = [];
