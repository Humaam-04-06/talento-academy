export type AiLanguage = 'en' | 'ur';
export type ChatRole = 'user' | 'assistant';
export type AssistantConfidence = 'high' | 'medium' | 'low';
export type KnowledgeSourceType =
  | 'course'
  | 'workshop'
  | 'mentor'
  | 'faq'
  | 'policy'
  | 'page';

export interface ChatTurn {
  role: ChatRole;
  content: string;
}

export interface AcademyAssistantRequest {
  message: string;
  language?: AiLanguage;
  conversationId?: string;
  history?: ChatTurn[];
}

export interface AcademyAssistantSource {
  sourceId: string;
  title: string;
  sourceType: KnowledgeSourceType;
  excerpt?: string;
  url?: string;
}

export interface AcademyAssistantAction {
  label: string;
  path: string;
}

export interface AcademyAssistantResponseData {
  conversationId: string;
  answer: string;
  language: AiLanguage;
  grounded: boolean;
  confidence: AssistantConfidence;
  escalate: boolean;
  sources: AcademyAssistantSource[];
  suggestedActions: AcademyAssistantAction[];
}
