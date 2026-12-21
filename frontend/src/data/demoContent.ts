import type { Course, Mentor, Workshop } from '@/types/catalogue';

export const DEMO_NOTICE =
  'Demo preview only. These examples show the interface and are not official published academy offerings.';

export const demoCourses: Course[] = [
  {
    id: 'demo-web-foundations',
    title: 'Web Foundations Studio',
    description:
      'A structured introduction to building accessible web interfaces, from layout systems to interactive components.',
    category: 'Development',
    level: 'beginner',
    duration: 'Preview duration',
    outcomes: [
      'Structure pages with semantic HTML',
      'Build responsive layouts',
      'Create reusable interface components',
    ],
    prerequisites: ['No prior coding experience required for this preview'],
    demo: true,
  },
  {
    id: 'demo-python-practice',
    title: 'Python Practice Lab',
    description:
      'A practice-led path through programming fundamentals, problem solving, and small applied projects.',
    category: 'Programming',
    level: 'beginner',
    duration: 'Preview duration',
    outcomes: [
      'Write clear Python programs',
      'Work with data structures',
      'Debug and explain solutions',
    ],
    prerequisites: ['Comfort using a computer'],
    demo: true,
  },
  {
    id: 'demo-data-thinking',
    title: 'Data Thinking Workshop Path',
    description:
      'An applied introduction to collecting, reading, and communicating insights from structured data.',
    category: 'Data',
    level: 'intermediate',
    duration: 'Preview duration',
    outcomes: [
      'Ask precise questions of a dataset',
      'Prepare and inspect data',
      'Present findings clearly',
    ],
    prerequisites: ['Basic spreadsheet or programming familiarity'],
    demo: true,
  },
];

export const demoWorkshops: Workshop[] = [
  {
    id: 'demo-portfolio-clinic',
    title: 'Portfolio Clinic',
    description: 'A guided session for reviewing project work and explaining technical decisions.',
    format: 'online',
    scheduleLabel: 'Schedule pending publication',
    dateLabel: 'Schedule pending publication',
    timeLabel: 'Time to be announced',
    mentorName: 'Academy mentor',
    mentorExpertise: [],
    demo: true,
  },
  {
    id: 'demo-ai-literacy',
    title: 'AI Literacy Studio',
    description: 'A practical introduction to using AI tools carefully in a learning workflow.',
    format: 'hybrid',
    scheduleLabel: 'Schedule pending publication',
    dateLabel: 'Schedule pending publication',
    timeLabel: 'Time to be announced',
    mentorName: 'Academy mentor',
    mentorExpertise: [],
    demo: true,
  },
];

export const demoMentors: Mentor[] = [
  {
    id: 'demo-mentor-practice',
    name: 'Practice Mentor',
    bio: 'A sample profile used to preview mentor presentation. Official mentor information will appear after publication.',
    expertise: ['Project reviews', 'Learning guidance'],
    availability: 'available',
    demo: true,
  },
];

export const learningInterests = [
  { id: 'web', label: 'Web development', detail: 'Interfaces, products, and front-end craft' },
  { id: 'programming', label: 'Programming foundations', detail: 'Logic, languages, and problem solving' },
  { id: 'data', label: 'Data and analytics', detail: 'Working with information and insight' },
  { id: 'ai', label: 'AI-assisted learning', detail: 'Using intelligent tools with care' },
  { id: 'design', label: 'Product and UX', detail: 'Clarity, systems, and user experience' },
  { id: 'career', label: 'Career preparation', detail: 'Practice, communication, and next steps' },
];

export const learningGoals = [
  { id: 'start', label: 'Start from the basics' },
  { id: 'build', label: 'Build practical projects' },
  { id: 'switch', label: 'Prepare for a new direction' },
  { id: 'deepen', label: 'Deepen existing skills' },
];
