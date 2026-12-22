import { randomUUID } from 'node:crypto';
import { isAiProviderConfigured } from '../../../config/aiProvider';
import { AiIntegrationError } from '../../../integrations/aiHttp';
import { generateChatCompletion } from '../../../integrations/llm.client';
import { AppError } from '../../../utils/apiResponse';
import { AI_META_MARKER, asMarkdown, asString, parseJsonObjectOrFallback } from '../shared/aiJson';
import { collectMarkdownStream } from '../shared/markdownStream';
import { PUBLIC_FAQ_STYLE_RULES, isCasualMessage, stripCasualDiagrams } from '../shared/chatStyle';
import {
  listPublicFaqs,
  listPublicMentors,
  listPublicWorkshops,
  listPublishedOpenCourses,
} from '../shared/publicKnowledge';
import { getChatbotPrompts, withAdminPrompt } from '../../settings/settings.service';
import {
  AiLanguage,
  PublicFaqRequest,
  PublicFaqResponseData,
  PublicFaqSource,
} from './publicFaq.types';

function isCasualGreeting(message: string): boolean {
  return isCasualMessage(message);
}

function validateRequest(input: PublicFaqRequest): void {
  if (!input.message || typeof input.message !== 'string' || input.message.trim().length < 1) {
    throw new AppError('A question is required', 400, 'AI_PUBLIC_FAQ_INVALID_INPUT');
  }
  if (input.language && input.language !== 'en' && input.language !== 'ur') {
    throw new AppError('Language must be en or ur', 400, 'AI_PUBLIC_FAQ_INVALID_INPUT');
  }
}

function mapSources(raw: unknown, allowed: Map<string, PublicFaqSource>): PublicFaqSource[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const sources: PublicFaqSource[] = [];
  for (const item of raw) {
    const sourceId =
      typeof item === 'string'
        ? item
        : item && typeof item === 'object'
          ? asString((item as Record<string, unknown>).sourceId)
          : '';
    const allowedSource = allowed.get(sourceId);
    if (allowedSource) {
      sources.push(allowedSource);
    }
  }
  return sources;
}

export async function answerPublicFaq(input: PublicFaqRequest): Promise<PublicFaqResponseData> {
  validateRequest(input);

  if (!isAiProviderConfigured()) {
    throw new AppError('AI provider is not configured', 503, 'AI_NOT_CONFIGURED');
  }

  const [faqs, courses, workshops, mentors] = await Promise.all([
    listPublicFaqs(),
    listPublishedOpenCourses(),
    listPublicWorkshops(),
    listPublicMentors(),
  ]);

  const language: AiLanguage = input.language ?? 'en';
  const conversationId = input.conversationId?.trim() || `faq_${randomUUID()}`;
  const allowedSources = new Map<string, PublicFaqSource>();
  const prompts = await getChatbotPrompts();
  const faqRules = withAdminPrompt(PUBLIC_FAQ_STYLE_RULES, prompts.faqChatPrompt);

  for (const faq of faqs) {
    allowedSources.set(`faq:${faq.id}`, {
      sourceId: `faq:${faq.id}`,
      title: faq.question,
      sourceType: 'faq',
      excerpt: faq.answer.slice(0, 180),
      url: '/inquiry',
    });
  }
  for (const course of courses) {
    allowedSources.set(`course:${course.id}`, {
      sourceId: `course:${course.id}`,
      title: course.title,
      sourceType: 'course',
      excerpt: course.description.slice(0, 180),
      url: `/courses/${course.id}`,
    });
  }
  for (const workshop of workshops) {
    allowedSources.set(`workshop:${workshop.id}`, {
      sourceId: `workshop:${workshop.id}`,
      title: workshop.title,
      sourceType: 'workshop',
      excerpt: workshop.description.slice(0, 180),
      url: '/workshops',
    });
  }
  for (const mentor of mentors) {
    allowedSources.set(`mentor:${mentor.id}`, {
      sourceId: `mentor:${mentor.id}`,
      title: mentor.name,
      sourceType: 'mentor',
      excerpt: mentor.bio.slice(0, 180),
      url: '/mentors',
    });
  }

  if (allowedSources.size === 0) {
    return {
      conversationId,
      answer: isCasualGreeting(input.message)
        ? 'Hi. I am the Talento Academy FAQ assistant. Ask me about this application, admissions, courses, workshops, or mentors.'
        : 'Approved public academy knowledge is not available yet. Please browse the public pages or send an inquiry.',
      language,
      grounded: false,
      sources: [],
      suggestedActions: [
        { label: 'Browse courses', path: '/courses' },
        { label: 'Contact the academy', path: '/inquiry' },
      ],
    };
  }

  try {
    const completion = await generateChatCompletion({
      json: true,
      temperature: 0.4,
      maxTokens: 1200,
      messages: [
        {
          role: 'system',
          content:
            `${faqRules} Return one JSON object only, with no surrounding markdown fence. Put Markdown only inside the answer string. JSON keys: answer, grounded, sources.`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            language,
            message: input.message.trim(),
            history: Array.isArray(input.history) ? input.history.slice(-12) : [],
            publicKnowledge: { faqs, courses, workshops, mentors },
          }),
        },
      ],
    });

    const parsed = parseJsonObjectOrFallback(completion.content, 'answer');
    const sources = mapSources(parsed.sources, allowedSources);

    return {
      conversationId,
      answer: stripCasualDiagrams(
        asMarkdown(parsed.answer) ||
          'That information is not available in the approved public academy knowledge.',
        input.message
      ),
      language,
      grounded: Boolean(parsed.grounded) && sources.length > 0,
      sources,
      suggestedActions: [
        { label: 'Browse courses', path: '/courses' },
        { label: 'Contact the academy', path: '/inquiry' },
      ],
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof AiIntegrationError) {
      throw new AppError(error.message, error.statusCode, error.code);
    }
    throw new AppError('Public FAQ assistant is temporarily unavailable', 502, 'AI_PUBLIC_FAQ_FAILED');
  }
}

export async function streamPublicFaq(
  input: PublicFaqRequest,
  onToken: (visibleMarkdown: string) => void
): Promise<PublicFaqResponseData> {
  validateRequest(input);

  if (!isAiProviderConfigured()) {
    throw new AppError('AI provider is not configured', 503, 'AI_NOT_CONFIGURED');
  }

  const [faqs, courses, workshops, mentors] = await Promise.all([
    listPublicFaqs(),
    listPublishedOpenCourses(),
    listPublicWorkshops(),
    listPublicMentors(),
  ]);

  const language: AiLanguage = input.language ?? 'en';
  const conversationId = input.conversationId?.trim() || `faq_${randomUUID()}`;
  const allowedSources = new Map<string, PublicFaqSource>();
  const prompts = await getChatbotPrompts();
  const faqRules = withAdminPrompt(PUBLIC_FAQ_STYLE_RULES, prompts.faqChatPrompt);

  for (const faq of faqs) {
    allowedSources.set(`faq:${faq.id}`, {
      sourceId: `faq:${faq.id}`,
      title: faq.question,
      sourceType: 'faq',
      excerpt: faq.answer.slice(0, 180),
      url: '/inquiry',
    });
  }
  for (const course of courses) {
    allowedSources.set(`course:${course.id}`, {
      sourceId: `course:${course.id}`,
      title: course.title,
      sourceType: 'course',
      excerpt: course.description.slice(0, 180),
      url: `/courses/${course.id}`,
    });
  }
  for (const workshop of workshops) {
    allowedSources.set(`workshop:${workshop.id}`, {
      sourceId: `workshop:${workshop.id}`,
      title: workshop.title,
      sourceType: 'workshop',
      excerpt: workshop.description.slice(0, 180),
      url: '/workshops',
    });
  }
  for (const mentor of mentors) {
    allowedSources.set(`mentor:${mentor.id}`, {
      sourceId: `mentor:${mentor.id}`,
      title: mentor.name,
      sourceType: 'mentor',
      excerpt: mentor.bio.slice(0, 180),
      url: '/mentors',
    });
  }

  if (allowedSources.size === 0) {
    const answer = isCasualGreeting(input.message)
      ? 'Hi. I am the Talento Academy FAQ assistant. Ask me about this application, admissions, courses, workshops, or mentors.'
      : 'Approved public academy knowledge is not available yet. Please browse the public pages or send an inquiry.';
    onToken(answer);
    return {
      conversationId,
      answer,
      language,
      grounded: false,
      sources: [],
      suggestedActions: [
        { label: 'Browse courses', path: '/courses' },
        { label: 'Contact the academy', path: '/inquiry' },
      ],
    };
  }

  try {
    const streamed = await collectMarkdownStream({
      temperature: 0.4,
      maxTokens: 1200,
      onToken,
      messages: [
        {
          role: 'system',
          content:
            `${faqRules} Write the answer as Markdown only. After the Markdown answer, write a new line with exactly ${AI_META_MARKER} and then one JSON object with keys grounded and sources.`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            language,
            message: input.message.trim(),
            history: Array.isArray(input.history) ? input.history.slice(-12) : [],
            publicKnowledge: { faqs, courses, workshops, mentors },
          }),
        },
      ],
    });

    const sources = mapSources(streamed.meta.sources, allowedSources);
    return {
      conversationId,
      answer: stripCasualDiagrams(
        streamed.markdown ||
          'That information is not available in the approved public academy knowledge.',
        input.message
      ),
      language,
      grounded: Boolean(streamed.meta.grounded) && sources.length > 0,
      sources,
      suggestedActions: [
        { label: 'Browse courses', path: '/courses' },
        { label: 'Contact the academy', path: '/inquiry' },
      ],
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof AiIntegrationError) {
      throw new AppError(error.message, error.statusCode, error.code);
    }
    throw new AppError('Public FAQ assistant is temporarily unavailable', 502, 'AI_PUBLIC_FAQ_FAILED');
  }
}
