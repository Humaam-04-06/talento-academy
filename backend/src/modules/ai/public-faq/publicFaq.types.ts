export type AiLanguage = 'en' | 'ur';

export interface PublicFaqChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface PublicFaqRequest {
  message: string;
  language?: AiLanguage;
  conversationId?: string;
  history?: PublicFaqChatTurn[];
}

export interface PublicFaqSource {
  sourceId: string;
  title: string;
  sourceType: 'faq' | 'course' | 'workshop' | 'mentor' | 'page';
  excerpt?: string;
  url?: string;
}

export interface PublicFaqResponseData {
  conversationId: string;
  answer: string;
  language: AiLanguage;
  grounded: boolean;
  sources: PublicFaqSource[];
  suggestedActions: Array<{ label: string; path: string }>;
}
