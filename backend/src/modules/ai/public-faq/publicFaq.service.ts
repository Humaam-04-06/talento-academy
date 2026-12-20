import { randomUUID } from 'node:crypto';
import { isAiProviderConfigured } from '../../../config/aiProvider';
import { AiIntegrationError } from '../../../integrations/aiHttp';
import { generateChatCompletion } from '../../../integrations/llm.client';
import { AppError } from '../../../utils/apiResponse';
import { asString, parseJsonObject } from '../shared/aiJson';
import {
  listPublicFaqs,
  listPublicMentors,
  listPublicWorkshops,
  listPublishedOpenCourses,
} from '../shared/publicKnowledge';
import {
  AiLanguage,
  PublicFaqRequest,
  PublicFaqResponseData,
  PublicFaqSource,
} from './publicFaq.types';

function validateRequest(input: PublicFaqRequest): void {
  if (!input.message || typeof input.message !== 'string' || input.message.trim().length < 4) {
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
      answer:
        'Approved public academy knowledge is not available yet. Please browse the public pages or send an inquiry.',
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
      temperature: 0.1,
      maxTokens: 800,
      messages: [
        {
          role: 'system',
          content:
            'You are the public Talento Academy FAQ assistant. Answer only from the provided public academy knowledge. Never use or request student records, admission files, grades, teacher private data, or admin settings. If the answer is not in the public context, say that the information is not published. Return JSON with keys: answer, grounded, sources.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            language,
            message: input.message.trim(),
            publicKnowledge: { faqs, courses, workshops, mentors },
          }),
        },
      ],
    });

    const parsed = parseJsonObject(completion.content, 'AI_PUBLIC_FAQ_INVALID_OUTPUT');
    const sources = mapSources(parsed.sources, allowedSources);

    return {
      conversationId,
      answer:
        asString(parsed.answer) ||
        'That information is not available in the approved public academy knowledge.',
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
