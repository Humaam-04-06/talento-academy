import { randomUUID } from 'node:crypto';
import { isAiProviderConfigured } from '../../../config/aiProvider';
import { generateChatCompletion, streamChatCompletion } from '../../../integrations/llm.client';
import { AiIntegrationError } from '../../../integrations/aiHttp';
import { AppError } from '../../../utils/apiResponse';
import { AuthenticatedAiUser } from '../shared/requireAuth';
import {
  AI_META_MARKER,
  asMarkdown,
  asNumber,
  asString,
  asStringArray,
  parseJsonObjectOrFallback,
} from '../shared/aiJson';
import { collectMarkdownStream } from '../shared/markdownStream';
import {
  COURSE_ADVISOR_STYLE_RULES,
  casualAdvisorReply,
  isCasualMessage,
  isCourseQuestion,
  isOutOfScopeForCourseAdvisor,
  stripCasualDiagrams,
  wantsDetailedCourseAnswer,
} from '../shared/chatStyle';
import { listPublishedOpenCourses, PublicCourseRecord } from '../shared/publicKnowledge';
import { getChatbotPrompts, withAdminPrompt } from '../../settings/settings.service';
import {
  CourseAdvisorLearningPath,
  CourseAdvisorProfile,
  CourseAdvisorRecommendation,
  CourseAdvisorRequest,
  CourseAdvisorResponseData,
} from './courseAdvisor.types';

function validateRequest(input: CourseAdvisorRequest): void {
  if (!input.message || typeof input.message !== 'string' || input.message.trim().length < 1) {
    throw new AppError('A message is required', 400, 'AI_ADVISOR_INVALID_INPUT');
  }
  if (input.language && input.language !== 'en' && input.language !== 'ur') {
    throw new AppError('Language must be en or ur', 400, 'AI_ADVISOR_INVALID_INPUT');
  }
}

function mergeProfile(
  current: CourseAdvisorProfile | undefined,
  incoming: CourseAdvisorProfile | undefined
): CourseAdvisorProfile {
  return {
    interests: incoming?.interests ?? current?.interests,
    goal: incoming?.goal ?? current?.goal,
    skillLevel: incoming?.skillLevel ?? current?.skillLevel,
    preferredFormat: incoming?.preferredFormat ?? current?.preferredFormat,
    weeklyHours: incoming?.weeklyHours ?? current?.weeklyHours,
  };
}

function mapRecommendations(
  raw: unknown,
  catalog: PublicCourseRecord[]
): CourseAdvisorRecommendation[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const byId = new Map(catalog.map((course) => [course.id, course]));
  const byTitle = new Map(catalog.map((course) => [course.title.trim().toLowerCase(), course]));
  const recommendations: CourseAdvisorRecommendation[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const record = item as Record<string, unknown>;
    const offeringId = asString(record.offeringId) || asString(record.courseId) || asString(record.id);
    const title = asString(record.title).toLowerCase();
    const course = byId.get(offeringId) || (title ? byTitle.get(title) : undefined);
    if (!course) {
      continue;
    }

    recommendations.push({
      id: asString(record.id) || `rec_${recommendations.length + 1}`,
      offeringType: 'course',
      offeringId: course.id,
      title: course.title,
      level: course.level,
      suitabilityScore: Math.min(1, Math.max(0, asNumber(record.suitabilityScore, 0.5))),
      reasons: asStringArray(record.reasons).slice(0, 4),
      officialPath: `/courses/${course.id}`,
    });
  }

  return recommendations.slice(0, 3);
}

function buildAdvisorResponse(options: {
  conversationId: string;
  input: CourseAdvisorRequest;
  catalog: PublicCourseRecord[];
  profile: CourseAdvisorProfile;
  disclaimer: string;
  reply: string;
  parsed: Record<string, unknown>;
}): CourseAdvisorResponseData {
  const courseIntent = isCourseQuestion(options.input.message, options.input.history ?? []);
  let recommendations = courseIntent ? mapRecommendations(options.parsed.recommendations, options.catalog) : [];
  const reply =
    stripCasualDiagrams(
      options.reply || 'I can help you compare the currently published courses that match your goal.',
      options.input.message
    ) || 'I can help you with courses whenever you are ready.';

  if (courseIntent && recommendations.length === 0 && !isCasualMessage(options.input.message)) {
    const replyText = reply.toLowerCase();
    recommendations = options.catalog
      .filter((course) => course.title.trim().length > 2 && replyText.includes(course.title.toLowerCase()))
      .slice(0, 3)
      .map((course, index) => ({
        id: `rec_${index + 1}`,
        offeringType: 'course' as const,
        offeringId: course.id,
        title: course.title,
        level: course.level,
        suitabilityScore: 0.7,
        reasons: ['This published course is currently open for admission and matches the advisor reply.'],
        officialPath: `/courses/${course.id}`,
      }));
  }

  const recommendedIds = new Set(recommendations.map((item) => item.offeringId));
  return {
    conversationId: options.conversationId,
    reply,
    profile: mergeProfile(options.profile, (options.parsed.profile as CourseAdvisorProfile) || undefined),
    recommendations,
    comparison: courseIntent
      ? options.catalog
          .filter((course) => recommendedIds.size === 0 || recommendedIds.has(course.id))
          .slice(0, 3)
          .map((course) => ({
            offeringId: course.id,
            title: course.title,
            level: course.level,
            duration: course.duration,
          }))
      : [],
    followUpQuestions: asStringArray(options.parsed.followUpQuestions).slice(0, 3),
    learningPath:
      courseIntent && wantsDetailedCourseAnswer(options.input.message)
        ? mapLearningPath(options.parsed.learningPath, options.input.message.trim())
        : undefined,
    disclaimer: options.disclaimer,
  };
}

function mapLearningPath(raw: unknown, fallbackGoal: string): CourseAdvisorLearningPath | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const record = raw as Record<string, unknown>;
  const phasesRaw = Array.isArray(record.phases) ? record.phases : [];
  const phases = phasesRaw
    .map((item, index) => {
      if (!item || typeof item !== 'object') {
        return null;
      }
      const phase = item as Record<string, unknown>;
      const title = asString(phase.title);
      if (!title) {
        return null;
      }
      return {
        order: asNumber(phase.order, index + 1),
        title,
        description: asString(phase.description) || 'Continue with the next practical step.',
        estimatedDuration: asString(phase.estimatedDuration) || 'Flexible pace',
        objectives: asStringArray(phase.objectives).slice(0, 6),
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 8);

  if (phases.length === 0) {
    return undefined;
  }

  return {
    learningGoal: asString(record.learningGoal) || fallbackGoal,
    estimatedDuration: asString(record.estimatedDuration) || 'Depends on weekly study hours',
    phases,
  };
}

export async function adviseCourse(
  user: AuthenticatedAiUser,
  input: CourseAdvisorRequest
): Promise<CourseAdvisorResponseData> {
  validateRequest(input);

  if (!isAiProviderConfigured()) {
    throw new AppError('AI provider is not configured', 503, 'AI_NOT_CONFIGURED');
  }

  const catalog = await listPublishedOpenCourses();
  const conversationId = input.conversationId?.trim() || `adv_${randomUUID()}`;
  const profile = mergeProfile(undefined, input.profile);
  const disclaimer =
    'Recommendations are advisory and use published academy courses that are currently open for admission only.';
  const prompts = await getChatbotPrompts();
  const advisorRules = withAdminPrompt(COURSE_ADVISOR_STYLE_RULES, prompts.courseAdvisorPrompt);

  if (isCasualMessage(input.message)) {
    return {
      conversationId,
      reply: casualAdvisorReply(input.message, user.name),
      profile,
      recommendations: [],
      comparison: [],
      followUpQuestions: [],
      disclaimer,
    };
  }

  if (isOutOfScopeForCourseAdvisor(input.message, input.history ?? [])) {
    return {
      conversationId,
      reply:
        'I am the Talento Academy Course Advisor, so I can help with courses, programs, and learning paths. I cannot help with application, dashboard, or unrelated questions.',
      profile,
      recommendations: [],
      comparison: [],
      followUpQuestions: ['Would you like help choosing a course?'],
      disclaimer,
    };
  }

  const catalogForModel = catalog.map((course) => ({
    offeringId: course.id,
    title: course.title,
    category: course.category,
    level: course.level,
    duration: course.duration,
    description: course.description,
    outcomes: course.outcomes,
    prerequisites: course.prerequisites,
    admissionOpen: course.admissionOpen,
  }));

  try {
    const completion = await generateChatCompletion({
      json: true,
      temperature: 0.4,
      maxTokens: 1800,
      messages: [
        {
          role: 'system',
          content:
            `${advisorRules} Return one JSON object only, with no surrounding markdown fence. Put Markdown only inside the reply string. Include learningPath only when the student asks for a roadmap, next steps, or a learning path. JSON keys: reply, profile, recommendations, comparison, followUpQuestions, learningPath. recommendations items must use offeringId values from the catalog only. Leave recommendations empty unless the user is asking about courses.`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            student: { name: user.name, role: user.role },
            language: input.language ?? 'en',
            message: input.message.trim(),
            profile,
            history: input.history ?? [],
            feedback: input.feedback ?? null,
            catalog: catalogForModel,
          }),
        },
      ],
    });

    const parsed = parseJsonObjectOrFallback(completion.content, 'reply');
    return buildAdvisorResponse({
      conversationId,
      input,
      catalog,
      profile,
      disclaimer,
      reply: asMarkdown(parsed.reply),
      parsed,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof AiIntegrationError) {
      throw new AppError(error.message, error.statusCode, error.code);
    }
    throw new AppError('Course advisor is temporarily unavailable', 502, 'AI_ADVISOR_FAILED');
  }
}

export async function streamAdviseCourse(
  user: AuthenticatedAiUser,
  input: CourseAdvisorRequest,
  onToken: (visibleMarkdown: string) => void
): Promise<CourseAdvisorResponseData> {
  validateRequest(input);

  if (!isAiProviderConfigured()) {
    throw new AppError('AI provider is not configured', 503, 'AI_NOT_CONFIGURED');
  }

  const catalog = await listPublishedOpenCourses();
  const conversationId = input.conversationId?.trim() || `adv_${randomUUID()}`;
  const profile = mergeProfile(undefined, input.profile);
  const disclaimer =
    'Recommendations are advisory and use published academy courses that are currently open for admission only.';
  const prompts = await getChatbotPrompts();
  const advisorRules = withAdminPrompt(COURSE_ADVISOR_STYLE_RULES, prompts.courseAdvisorPrompt);

  if (isCasualMessage(input.message)) {
    const reply = casualAdvisorReply(input.message, user.name);
    onToken(reply);
    return {
      conversationId,
      reply,
      profile,
      recommendations: [],
      comparison: [],
      followUpQuestions: [],
      disclaimer,
    };
  }

  if (isOutOfScopeForCourseAdvisor(input.message, input.history ?? [])) {
    const reply =
      'I am the Talento Academy Course Advisor, so I can help with courses, programs, and learning paths. I cannot help with application, dashboard, or unrelated questions.';
    onToken(reply);
    return {
      conversationId,
      reply,
      profile,
      recommendations: [],
      comparison: [],
      followUpQuestions: ['Would you like help choosing a course?'],
      disclaimer,
    };
  }

  const catalogForModel = catalog.map((course) => ({
    offeringId: course.id,
    title: course.title,
    category: course.category,
    level: course.level,
    duration: course.duration,
    description: course.description,
    outcomes: course.outcomes,
    prerequisites: course.prerequisites,
    admissionOpen: course.admissionOpen,
  }));

  try {
    const streamed = await collectMarkdownStream({
      temperature: 0.4,
      maxTokens: 1800,
      onToken,
      messages: [
        {
          role: 'system',
          content:
            `${advisorRules} Write the student-facing answer as Markdown only. After the Markdown answer, write a new line with exactly ${AI_META_MARKER} and then one JSON object with keys profile, recommendations, comparison, followUpQuestions, learningPath. recommendations items must use offeringId values from the catalog only. Leave recommendations empty unless the user is asking about courses. Include learningPath only when the student asks for a roadmap, next steps, or a learning path.`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            student: { name: user.name, role: user.role },
            language: input.language ?? 'en',
            message: input.message.trim(),
            profile,
            history: input.history ?? [],
            feedback: input.feedback ?? null,
            catalog: catalogForModel,
          }),
        },
      ],
    });

    return buildAdvisorResponse({
      conversationId,
      input,
      catalog,
      profile,
      disclaimer,
      reply: streamed.markdown,
      parsed: streamed.meta,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof AiIntegrationError) {
      throw new AppError(error.message, error.statusCode, error.code);
    }
    throw new AppError('Course advisor is temporarily unavailable', 502, 'AI_ADVISOR_FAILED');
  }
}
