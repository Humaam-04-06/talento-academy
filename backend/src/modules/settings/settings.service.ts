import { AcademySettings } from '../../models/AcademySettings.model';

async function getOrCreateSettings() {
  return AcademySettings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { upsert: true, returnDocument: 'after' }
  );
}

export async function getAcademySettings() {
  const settings = await getOrCreateSettings();
  return {
    faqChatPrompt: settings?.faqChatPrompt ?? '',
    courseAdvisorPrompt: settings?.courseAdvisorPrompt ?? '',
    publicFaqContext: settings?.publicFaqContext ?? '',
    admissionsOpen: settings?.admissionsOpen ?? true,
    publicFaqWidgetEnabled: settings?.publicFaqWidgetEnabled ?? true,
  };
}

export async function updateAcademySettings(
  input: { faqChatPrompt?: string; courseAdvisorPrompt?: string },
  adminUserId: string
) {
  const updates: Record<string, unknown> = { updatedBy: adminUserId };
  if (typeof input.faqChatPrompt === 'string') {
    updates.faqChatPrompt = input.faqChatPrompt.trim();
  }
  if (typeof input.courseAdvisorPrompt === 'string') {
    updates.courseAdvisorPrompt = input.courseAdvisorPrompt.trim();
  }

  const settings = await AcademySettings.findOneAndUpdate(
    { key: 'default' },
    { $set: updates, $setOnInsert: { key: 'default' } },
    { upsert: true, returnDocument: 'after' }
  );

  return {
    faqChatPrompt: settings?.faqChatPrompt ?? '',
    courseAdvisorPrompt: settings?.courseAdvisorPrompt ?? '',
  };
}

export async function getChatbotPrompts() {
  const settings = await AcademySettings.findOne({ key: 'default' }).lean();
  return {
    faqChatPrompt: settings?.faqChatPrompt?.trim() ?? '',
    courseAdvisorPrompt: settings?.courseAdvisorPrompt?.trim() ?? '',
  };
}

export function withAdminPrompt(basePrompt: string, adminPrompt: string): string {
  if (!adminPrompt) {
    return basePrompt;
  }
  return `${basePrompt} Follow these academy admin instructions: ${adminPrompt}`;
}
