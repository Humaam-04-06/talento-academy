import { randomUUID } from 'node:crypto';
import { isAiProviderConfigured } from '../../../config/aiProvider';
import { AiIntegrationError } from '../../../integrations/aiHttp';
import { generateChatCompletion } from '../../../integrations/llm.client';
import { AppError } from '../../../utils/apiResponse';
import { buildRagPrompt } from '../../../rag/promptBuilder';
import { retrieveKnowledge } from '../../../rag/retriever';
import { AI_META_MARKER, asMarkdown, asString, parseJsonObjectOrFallback } from '../shared/aiJson';
import { collectMarkdownStream } from '../shared/markdownStream';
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

const ASSISTANT_STYLE_RULES = [
  'You are the personal Talento Academy Assistant chatting with one authenticated student.',
  'Talk naturally, the way ChatGPT or Gemini would. Greet the student, answer follow-ups, and keep casual conversation short.',
  'Always use that student\'s name and authorized records from studentContext, including enrollments, assignments, quizzes, progress, and admissions.',
  'Match the student\'s tone.',
  'If the student greets you, thanks you, or makes small talk, reply in a short natural conversation. Do not add headings, diagrams, code, or a full course dump unless they asked for it.',
  'Do not sell or dump courses on every turn. Talk about courses only when the student asks about courses, study goals, or their own enrollments.',
  'If the student asks an academy, application, or study question, explain it clearly and in useful detail with their own records.',
  'If the question is about code, programming, or a technical concept, include a clear explanation and a fenced code example when it helps.',
  'When the student asks for more detail about a course or a multi-step process, explain thoroughly. Include a fenced mermaid diagram only when they ask for a process, steps, architecture, or flow, or when a diagram is genuinely needed for a detailed explanation.',
  'Never add a diagram to a greeting or casual chat.',
  'Use only the provided live authorized organization context. Never mention other students, private teacher data, admin settings, fees, or policies that are not in the context.',
  'If the answer is not supported, say so.',
].join(' ');

function isCasualMessage(message: string): boolean {
  const text = message.trim().toLowerCase();
  return text.length <= 48 && /^(hi+|hello+|hey+|salam|assalamu? ?alaikum|thanks|thank you|ok|okay|yo)\b/.test(text);
}

function stripCasualDiagrams(answer: string, message: string): string {
  if (!isCasualMessage(message)) return answer;
  return answer.replace(/```mermaid[\s\S]*?```/gi, '').replace(/\n{3,}/g, '\n\n').trim();
}

function validateRequest(input: AcademyAssistantRequest): void {
  if (!input.message || typeof input.message !== 'string' || input.message.trim().length < 2) {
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

  let retrievedChunks: Array<{ sourceId: string; title: string; excerpt?: string; text: string }> = [];
  try {
    const retrieval = await retrieveKnowledge({
      query: input.message.trim(),
      studentId: user.id,
      allowedCourseIds: learningContext.authorizedCourseIds,
    });
    retrievedChunks = retrieval.chunks.map((chunk) => ({
      sourceId: chunk.source.sourceId,
      title: chunk.source.title,
      excerpt: chunk.source.excerpt,
      text: chunk.text,
    }));
    buildRagPrompt({
      question: input.message.trim(),
      retrieval,
      studentScoped: true,
    });
  } catch {
    retrievedChunks = [];
  }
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
  for (const chunk of retrievedChunks) {
    allowedSources.set(chunk.sourceId, {
      sourceId: chunk.sourceId,
      title: chunk.title,
      sourceType: 'course',
      excerpt: chunk.excerpt,
      url: '/dashboard',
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
      temperature: 0.3,
      maxTokens: 2400,
      messages: [
        {
          role: 'system',
          content:
            `${ASSISTANT_STYLE_RULES} If the answer is not supported, set escalate true. Return one JSON object only, with no surrounding markdown fence. Put Markdown only inside the answer string. JSON keys: answer, grounded, confidence, escalate, sources, suggestedActions.`,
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
            retrievedAuthorizedMaterials: retrievedChunks,
          }),
        },
      ],
    });

    const parsed = parseJsonObjectOrFallback(completion.content, 'answer');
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
        stripCasualDiagrams(
          asMarkdown(parsed.answer) || 'I could not find an approved academy source for that question.',
          input.message
        ),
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

export async function streamAcademyAssistant(
  user: AuthenticatedAiUser,
  input: AcademyAssistantRequest,
  onToken: (visibleMarkdown: string) => void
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

  let retrievedChunks: Array<{ sourceId: string; title: string; excerpt?: string; text: string }> = [];
  try {
    const retrieval = await retrieveKnowledge({
      query: input.message.trim(),
      studentId: user.id,
      allowedCourseIds: learningContext.authorizedCourseIds,
    });
    retrievedChunks = retrieval.chunks.map((chunk) => ({
      sourceId: chunk.source.sourceId,
      title: chunk.source.title,
      excerpt: chunk.source.excerpt,
      text: chunk.text,
    }));
    buildRagPrompt({
      question: input.message.trim(),
      retrieval,
      studentScoped: true,
    });
  } catch {
    retrievedChunks = [];
  }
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
  for (const chunk of retrievedChunks) {
    allowedSources.set(chunk.sourceId, {
      sourceId: chunk.sourceId,
      title: chunk.title,
      sourceType: 'course',
      excerpt: chunk.excerpt,
      url: '/dashboard',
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
    const streamed = await collectMarkdownStream({
      temperature: 0.3,
      maxTokens: 2400,
      onToken,
      messages: [
        {
          role: 'system',
          content:
            `${ASSISTANT_STYLE_RULES} Write the answer as Markdown only. After the Markdown answer, write a new line with exactly ${AI_META_MARKER} and then one JSON object with keys grounded, confidence, escalate, sources, suggestedActions.`,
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
            retrievedAuthorizedMaterials: retrievedChunks,
          }),
        },
      ],
    });

    const sources = mapSources(streamed.meta.sources, allowedSources);
    const confidenceValue = asString(streamed.meta.confidence);
    const confidence: AssistantConfidence =
      confidenceValue === 'high' || confidenceValue === 'medium' || confidenceValue === 'low'
        ? confidenceValue
        : sources.length > 0
          ? 'medium'
          : 'low';

    return {
      conversationId,
      answer:
        stripCasualDiagrams(
          streamed.markdown || 'I could not find an approved academy source for that question.',
          input.message
        ),
      language,
      grounded: Boolean(streamed.meta.grounded) && sources.length > 0,
      confidence,
      escalate: Boolean(streamed.meta.escalate) || sources.length === 0,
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
