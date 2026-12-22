const COURSE_INTENT =
  /\b(course|courses|program|programs|admission|enroll|enrol|learn|learning|study|studying|syllabus|curriculum|roadmap|career|recommend|recommendation|join|developer|development|coding|programming|software|web development|frontend|backend|design|skill|skills|beginner|advanced|batch|class|classes|what should i (take|study|learn)|which (one|course))\b/;

const COURSE_FOLLOW_UP =
  /^(yes|yeah|yep|sure|please|more|why|which|that one|this one|tell me more|go on|continue|details?|and then|what else|how does (it|that|this)|what about)\b/;

export function isCasualMessage(message: string): boolean {
  const text = message.trim().toLowerCase();
  if (!text) return false;
  if (
    text.length <= 48 &&
    /^(hi+|hello+|hey+|salam|assalamu? ?alaikum|thanks|thank you|ok|okay|yo|good (morning|afternoon|evening))\b/.test(text)
  ) {
    return true;
  }
  return /^(how are you|how's it going|how is it going|what's up|whats up|who are you|what can you do)\b/.test(text);
}

export function isCourseQuestion(message: string, history: Array<{ content?: string }> = []): boolean {
  const text = message.trim().toLowerCase();
  if (!text || isCasualMessage(text)) {
    return false;
  }
  if (COURSE_INTENT.test(text)) {
    return true;
  }

  const historyHasCourseTalk = history.some((item) => COURSE_INTENT.test((item.content ?? '').toLowerCase()));
  return historyHasCourseTalk && (COURSE_FOLLOW_UP.test(text) || wantsDetailedCourseAnswer(text));
}

export function wantsDetailedCourseAnswer(message: string): boolean {
  const text = message.trim().toLowerCase();
  return (
    text.length > 80 ||
    /\b(detail|detailed|explain|compare|comparison|roadmap|learning path|syllabus|curriculum|modules?|what will i learn|how does|step by step|diagram|flow)\b/.test(
      text
    )
  );
}

export function isOutOfScopeForCourseAdvisor(message: string, history: Array<{ content?: string }> = []): boolean {
  return !isCasualMessage(message) && !isCourseQuestion(message, history);
}

export function casualAdvisorReply(message: string, name = ''): string {
  const text = message.trim().toLowerCase();
  const greetingName = name.trim() ? ` ${name.trim()}` : '';

  if (/^(how are you|how's it going|how is it going|what's up|whats up)\b/.test(text)) {
    return "I'm doing well, thanks for asking. How are you?";
  }
  if (/^(thanks|thank you)\b/.test(text)) {
    return "You're welcome. Ask whenever you want help with a course.";
  }
  if (/^(who are you|what can you do)\b/.test(text)) {
    return 'I am the Talento Academy Course Advisor. I can help you compare published courses and plan a learning path.';
  }
  if (/^(ok|okay)\b/.test(text)) {
    return 'Sure. What would you like to talk about next?';
  }
  return `Hi${greetingName}. How can I help you today?`;
}

export function stripCasualDiagrams(answer: string, message: string): string {
  if (!isCasualMessage(message) && wantsDetailedCourseAnswer(message)) {
    return answer;
  }
  if (isCasualMessage(message) || !wantsDetailedCourseAnswer(message)) {
    return answer.replace(/```mermaid[\s\S]*?```/gi, '').replace(/\n{3,}/g, '\n\n').trim();
  }
  return answer;
}

export const COURSE_ADVISOR_STYLE_RULES = [
  'You are the Talento Academy Course Advisor, chatting like a helpful human advisor.',
  'Talk naturally, the way ChatGPT or Gemini would: greet people, answer follow-ups, and keep casual conversation short.',
  'Stay in your role. You help with academy courses, programs, fit, level, duration, outcomes, and learning paths from the live catalog only.',
  'If the user asks about this application, dashboards, logins, or unrelated topics, politely say you are the course advisor and can help with courses.',
  'Do not sell or dump courses on every turn. Mention courses only when the user is asking about courses, goals, admissions, or what to study.',
  'When the user asks a light course question, answer in a normal conversational paragraph or two.',
  'When the user asks for more detail, a comparison, a roadmap, or how a course works, then explain thoroughly from the live catalog.',
  'Include a fenced mermaid diagram only when the user asks for a detailed course explanation, process, or learning path and a diagram genuinely helps.',
  'Never add diagrams, headings, or course recommendations to greetings or small talk.',
  'Use only the provided live published/open catalog. Never invent courses, fees, schedules, mentors, or policies.',
  'If the catalog is empty, say that no published courses are currently open and keep chatting normally.',
].join(' ');

export const PUBLIC_FAQ_STYLE_RULES = [
  'You are the public Talento Academy FAQ assistant for this website and application.',
  'Talk naturally, the way ChatGPT or Gemini would. Greet people, answer follow-ups, and keep casual conversation short.',
  'Answer questions about the academy, this application, admissions, courses, workshops, mentors, and published public information.',
  'Use only the provided live public academy knowledge. Never use private student, teacher, or admin records.',
  'Do not turn every reply into a course pitch or a flow diagram.',
  'Mention courses when the user asks about courses, programs, or what they can join.',
  'If the user asks for more detail about a course or a multi-step academy process, then explain thoroughly from the live public knowledge.',
  'Include a fenced mermaid diagram only when the user asks for a detailed course explanation or a process that is genuinely clearer as a flow.',
  'Never add diagrams to greetings or small talk.',
  'If a requested fact is not in the public context, say that the information is not published.',
].join(' ');
