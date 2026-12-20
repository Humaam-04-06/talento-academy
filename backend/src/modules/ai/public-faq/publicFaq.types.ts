export type AiLanguage = 'en' | 'ur';

export interface PublicFaqRequest {
  message: string;
  language?: AiLanguage;
  conversationId?: string;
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
