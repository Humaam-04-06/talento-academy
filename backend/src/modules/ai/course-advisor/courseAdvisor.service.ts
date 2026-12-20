import { randomUUID } from 'node:crypto';
import { isAiProviderConfigured } from '../../../config/aiProvider';
import { generateChatCompletion } from '../../../integrations/llm.client';
import { AiIntegrationError } from '../../../integrations/aiHttp';
import { AppError } from '../../../utils/apiResponse';
import { AuthenticatedAiUser } from '../shared/requireAuth';
import { asNumber, asString, asStringArray, parseJsonObject } from '../shared/aiJson';
import { listPublishedOpenCourses, PublicCourseRecord } from '../shared/publicKnowledge';
import {
  CourseAdvisorProfile,
  CourseAdvisorRecommendation,
  CourseAdvisorRequest,
  CourseAdvisorResponseData,
} from './courseAdvisor.types';

function validateRequest(input: CourseAdvisorRequest): void {
  if (!input.message || typeof input.message !== 'string' || input.message.trim().length < 8) {
    throw new AppError('A more specific course question or goal is required', 400, 'AI_ADVISOR_INVALID_INPUT');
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
  const recommendations: CourseAdvisorRecommendation[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const record = item as Record<string, unknown>;
    const offeringId = asString(record.offeringId);
    const course = byId.get(offeringId);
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

  if (catalog.length === 0) {
    return {
      conversationId,
      reply:
        'No published courses are currently open for admission, so I cannot recommend an official program yet. Please check the courses page later or send an inquiry.',
      profile,
      recommendations: [],
      comparison: [],
      followUpQuestions: ['Would you like to send an inquiry while admissions are being updated?'],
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
      temperature: 0.2,
      maxTokens: 900,
      messages: [
        {
          role: 'system',
          content:
            'You are the Talento Academy Course Advisor. Recommend only courses from the provided published/open catalog. Never invent courses, fees, schedules, mentors, or policies. Return JSON with keys: reply, profile, recommendations, comparison, followUpQuestions. recommendations items must use offeringId values from the catalog only.',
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

    const parsed = parseJsonObject(completion.content, 'AI_ADVISOR_INVALID_OUTPUT');
    const recommendations = mapRecommendations(parsed.recommendations, catalog);
    const recommendedIds = new Set(recommendations.map((item) => item.offeringId));

    return {
      conversationId,
      reply:
        asString(parsed.reply) ||
        'I can help you compare the currently published courses that match your goal.',
      profile: mergeProfile(profile, (parsed.profile as CourseAdvisorProfile) || undefined),
      recommendations,
      comparison: catalog
        .filter((course) => recommendedIds.size === 0 || recommendedIds.has(course.id))
        .slice(0, 3)
        .map((course) => ({
          offeringId: course.id,
          title: course.title,
          level: course.level,
          duration: course.duration,
        })),
      followUpQuestions: asStringArray(parsed.followUpQuestions).slice(0, 3),
      disclaimer,
    };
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
