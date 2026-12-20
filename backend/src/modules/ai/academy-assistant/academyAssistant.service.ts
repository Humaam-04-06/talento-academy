import { randomUUID } from 'node:crypto';
import { isAiProviderConfigured } from '../../../config/aiProvider';
import { AiIntegrationError } from '../../../integrations/aiHttp';
import { generateChatCompletion } from '../../../integrations/llm.client';
import { AppError } from '../../../utils/apiResponse';
import { asString, parseJsonObject } from '../shared/aiJson';
import {
  listPublicFaqs,
  listPublishedOpenCourses,
} from '../shared/publicKnowledge';
import { AuthenticatedAiUser } from '../shared/requireAuth';
import { loadStudentLearningContext } from '../shared/studentLearningContext';
import {
  AcademyAssistantRequest,
  AcademyAssistantResponseData,
  AcademyAssistantSource,
  AiLanguage,
  AssistantConfidence,
} from './academyAssistant.types';

function validateRequest(input: AcademyAssistantRequest): void {
  if (!input.message || typeof input.message !== 'string' || input.message.trim().length < 4) {
    throw new AppError('A question is required', 400, 'AI_ASSISTANT_INVALID_INPUT');
  }
  if (input.language && input.language !== 'en' && input.language !== 'ur') {
    throw new AppError('Language must be en or ur', 400, 'AI_ASSISTANT_INVALID_INPUT');
  }
}

function mapSources(raw: unknown, allowed: Map<string, AcademyAssistantSource>): AcademyAssistantSource[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const sources: AcademyAssistantSource[] = [];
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

export async function answerAcademyAssistant(
  user: AuthenticatedAiUser,
  input: AcademyAssistantRequest
): Promise<AcademyAssistantResponseData> {
  validateRequest(input);

  if (user.role !== 'student') {
    throw new AppError(
      'The personal academy assistant is available to authenticated students only',
      403,
      'AI_ASSISTANT_STUDENT_ONLY'
    );
  }

  if (!isAiProviderConfigured()) {
    throw new AppError('AI provider is not configured', 503, 'AI_NOT_CONFIGURED');
  }

  const [courses, faqs, learningContext] = await Promise.all([
    listPublishedOpenCourses(),
    listPublicFaqs(),
    loadStudentLearningContext(user.id),
  ]);
  const language: AiLanguage = input.language ?? 'en';
  const conversationId = input.conversationId?.trim() || `asst_${randomUUID()}`;

  const allowedSources = new Map<string, AcademyAssistantSource>();
  for (const course of courses) {
    allowedSources.set(`course:${course.id}`, {
      sourceId: `course:${course.id}`,
      title: course.title,
      sourceType: 'course',
      excerpt: course.description.slice(0, 180),
      url: `/courses/${course.id}`,
    });
  }
  for (const faq of faqs) {
    allowedSources.set(`faq:${faq.id}`, {
      sourceId: `faq:${faq.id}`,
      title: faq.question,
      sourceType: 'faq',
      excerpt: faq.answer.slice(0, 180),
      url: '/inquiry',
    });
  }
  for (const record of [
    ...learningContext.enrollments,
    ...learningContext.progress,
    ...learningContext.assignments,
    ...learningContext.quizHistory,
    ...learningContext.admissions,
  ]) {
    allowedSources.set(`${record.kind}:${record.id}`, {
      sourceId: `${record.kind}:${record.id}`,
      title: record.title || `${record.kind} record`,
      sourceType: 'course',
      excerpt: [record.status, record.progress, record.score].filter(Boolean).join(' · ').slice(0, 180),
      url: '/dashboard',
    });
  }

  const studentContext = {
    studentId: user.id,
    name: user.name,
    role: user.role,
    enrollments: learningContext.enrollments,
    progress: learningContext.progress,
    assignments: learningContext.assignments,
    quizHistory: learningContext.quizHistory,
    admissions: learningContext.admissions,
    note: learningContext.note,
  };

  try {
    const completion = await generateChatCompletion({
      json: true,
      temperature: 0.1,
      maxTokens: 900,
      messages: [
        {
          role: 'system',
          content:
            'You are the personal Talento Academy Assistant for one authenticated student. Use only the provided authorized context. Never mention other students, private teacher data, admin settings, fees, or policies that are not in the context. If the answer is not supported, say so and set escalate true. Return JSON with keys: answer, grounded, confidence, escalate, sources, suggestedActions.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            language,
            message: input.message.trim(),
            history: input.history ?? [],
            studentContext,
            authorizedCourses: courses,
            approvedFaqs: faqs,
          }),
        },
      ],
    });

    const parsed = parseJsonObject(completion.content, 'AI_ASSISTANT_INVALID_OUTPUT');
    const sources = mapSources(parsed.sources, allowedSources);
    const confidenceValue = asString(parsed.confidence);
    const confidence: AssistantConfidence =
      confidenceValue === 'high' || confidenceValue === 'medium' || confidenceValue === 'low'
        ? confidenceValue
        : sources.length > 0
          ? 'medium'
          : 'low';

    return {
      conversationId,
      answer:
        asString(parsed.answer) ||
        'I could not find an approved academy source for that question.',
      language,
      grounded: Boolean(parsed.grounded) && sources.length > 0,
      confidence,
      escalate: Boolean(parsed.escalate) || sources.length === 0,
      sources,
      suggestedActions: [
        { label: 'Browse courses', path: '/courses' },
        { label: 'Open my dashboard', path: '/dashboard' },
      ],
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof AiIntegrationError) {
      throw new AppError(error.message, error.statusCode, error.code);
    }
    throw new AppError('Academy assistant is temporarily unavailable', 502, 'AI_ASSISTANT_FAILED');
  }
}
