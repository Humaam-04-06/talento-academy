import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { AcademySettings } from '../models/AcademySettings.model';
import { AdmissionApplication } from '../models/AdmissionApplication.model';
import { Batch } from '../models/Batch.model';
import { Course } from '../models/Course.model';
import { CourseModule } from '../models/CourseModule.model';
import { CourseTeacherAssignment } from '../models/CourseTeacherAssignment.model';
import { Enrollment } from '../models/Enrollment.model';
import { FAQ } from '../models/FAQ.model';
import { LearningMaterial } from '../models/LearningMaterial.model';
import { Lesson } from '../models/Lesson.model';
import { Mentor } from '../models/Mentor.model';
import { Notification } from '../models/Notification.model';
import { Quiz } from '../models/Quiz.model';
import { QuizQuestion } from '../models/QuizQuestion.model';
import { StudentProfile } from '../models/StudentProfile.model';
import { TeacherProfile } from '../models/TeacherProfile.model';
import { User } from '../models/User.model';
import { Workshop } from '../models/Workshop.model';

dotenv.config();

const SALT_ROUNDS = 10;

async function ensureUser(input: {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'teacher' | 'student';
}) {
  const email = input.email.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    return existing;
  }
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  return User.create({
    name: input.name,
    email,
    passwordHash,
    role: input.role,
    status: 'active',
  });
}

async function seed(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('MONGODB_URI is missing in backend/.env');
  }

  console.log('[seed] Connecting to MongoDB...');
  await mongoose.connect(uri);

  // 1. Users (Admin, Teacher, Students)
  const admin = await ensureUser({
    name: 'Talento Admin',
    email: 'admin@demo.talento.local',
    password: 'DemoOnly-Admin-2026',
    role: 'admin',
  });

  const teacher1 = await ensureUser({
    name: 'Demo Teacher One',
    email: 'teacher1@demo.talento.local',
    password: 'DemoOnly-Teacher-2026',
    role: 'teacher',
  });

  const student1 = await ensureUser({
    name: 'Demo Student One',
    email: 'student1@demo.talento.local',
    password: 'DemoOnly-Student-2026',
    role: 'student',
  });

  const student2 = await ensureUser({
    name: 'Demo Student Two',
    email: 'student2@demo.talento.local',
    password: 'DemoOnly-Student-2026',
    role: 'student',
  });

  const teacher2 = await ensureUser({
    name: 'Demo Teacher Two',
    email: 'teacher2@demo.talento.local',
    password: 'DemoOnly-Teacher-2026',
    role: 'teacher',
  });

  // 2. Teacher & Student Profiles
  await TeacherProfile.findOneAndUpdate(
    { user: teacher1._id },
    {
      $setOnInsert: {
        user: teacher1._id,
    bio: 'Pre-activated demo teacher account for local LMS walkthroughs.',
        expertise: ['TypeScript', 'Node.js', 'React', 'MongoDB', 'AI Engineering'],
        availability: 'available',
        assignedCourses: [],
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await TeacherProfile.findOneAndUpdate(
    { user: teacher2._id },
    { $setOnInsert: { user: teacher2._id, bio: 'Pre-activated demo teacher account.', expertise: ['JavaScript', 'Web Development'], availability: 'available', assignedCourses: [] } },
    { upsert: true, returnDocument: 'after' }
  );

  await StudentProfile.findOneAndUpdate(
    { user: student1._id },
    {
      $setOnInsert: {
        user: student1._id,
        mobile: '00000000001',
        city: 'Demo City',
        educationLevel: 'bachelors',
        institutionName: 'Demo Institute',
        passingYear: 2025,
        learningGoal: 'Practice full-stack web development in a demo environment.',
        enrollmentStatus: 'ENROLLED',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await StudentProfile.findOneAndUpdate(
    { user: student2._id },
    {
      $setOnInsert: {
        user: student2._id,
        mobile: '00000000002',
        city: 'Sample City',
        educationLevel: 'intermediate',
        institutionName: 'Sample Institute',
        passingYear: 2026,
        learningGoal: 'Start a career in modern web development.',
        enrollmentStatus: 'APPLICANT',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  // 3. Courses (2 Published/Open + 1 Draft)
  const webCourse = await Course.findOneAndUpdate(
    { slug: 'fullstack-web-development' },
    {
      $setOnInsert: {
        title: 'Full-Stack Web Development',
        slug: 'fullstack-web-development',
        description: 'Master React, TypeScript, Node.js, Express, and MongoDB by shipping real-world projects.',
        category: 'Web Development',
        level: 'beginner',
        duration: '12 weeks',
        outcomes: ['Build REST APIs with Express & TS', 'Design MongoDB schemas', 'Deploy full-stack apps'],
        prerequisites: ['Basic HTML/CSS', 'Fundamental JavaScript'],
        isPublished: true,
        admissionOpen: true,
        status: 'PUBLISHED',
        thumbnail: 'https://example.com/demo-fullstack-thumbnail.jpg',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const aiCourse = await Course.findOneAndUpdate(
    { slug: 'applied-ai-engineering' },
    {
      $setOnInsert: {
        title: 'Applied AI Engineering',
        slug: 'applied-ai-engineering',
        description: 'Hands-on training in LLMs, RAG pipelines, embeddings, and vector databases.',
        category: 'AI & Data',
        level: 'intermediate',
        duration: '10 weeks',
        outcomes: ['Build RAG chatbots', 'Integrate Gemini/OpenAI APIs', 'Evaluate LLM outputs'],
        prerequisites: ['JavaScript or Python basics'],
        isPublished: true,
        admissionOpen: true,
        status: 'PUBLISHED',
        thumbnail: 'https://example.com/demo-ai-thumbnail.jpg',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await Course.findOneAndUpdate(
    { slug: 'cloud-devops-foundations' },
    {
      $setOnInsert: {
        title: 'Cloud & DevOps Foundations',
        slug: 'cloud-devops-foundations',
        description: 'Upcoming cohort covering Docker, CI/CD, and cloud deployments.',
        category: 'Cloud',
        level: 'intermediate',
        duration: '8 weeks',
        outcomes: ['Containerize apps', 'Automate deployments'],
        prerequisites: ['Linux basics'],
        isPublished: false,
        admissionOpen: false,
        status: 'DRAFT',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await TeacherProfile.updateOne(
    { user: teacher1._id },
    { $addToSet: { assignedCourses: { $each: [webCourse._id, aiCourse._id] } } }
  );
  await TeacherProfile.updateOne(
    { user: teacher2._id },
    { $addToSet: { assignedCourses: aiCourse._id } }
  );
  await CourseTeacherAssignment.findOneAndUpdate(
    { course: aiCourse._id, teacher: teacher2._id },
    { $setOnInsert: { course: aiCourse._id, teacher: teacher2._id, assignedBy: admin._id, isActive: true } },
    { upsert: true, returnDocument: 'after' }
  );

  // 4. Modules, Lessons & Materials for Web Course
  const mod1 = await CourseModule.findOneAndUpdate(
    { course: webCourse._id, sortOrder: 1 },
    {
      $setOnInsert: {
        course: webCourse._id,
        title: 'Foundations of TypeScript & Node.js',
        description: 'Core TypeScript types, async patterns, and Express setup.',
        sortOrder: 1,
        isPublished: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const lesson1 = await Lesson.findOneAndUpdate(
    { module: mod1._id, sortOrder: 1 },
    {
      $setOnInsert: {
        course: webCourse._id,
        module: mod1._id,
        title: 'Building Your First Express + TS API',
        content: 'Set up routes, controllers, services, and environment validation.',
        durationMinutes: 45,
        sortOrder: 1,
        isPublished: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const demoQuiz = await Quiz.findOneAndUpdate(
    { course: webCourse._id, title: 'Demo mixed question quiz' },
    { $set: { course: webCourse._id, module: mod1._id, createdBy: teacher1._id, title: 'Demo mixed question quiz', description: 'Demo-only objective and short-answer quiz.', timeLimitMinutes: 20, questionCount: 2, passingScorePercent: 60, difficulty: 'easy', source: 'MANUAL', isPublished: true } },
    { upsert: true, returnDocument: 'after' }
  );
  await QuizQuestion.findOneAndUpdate(
    { quiz: demoQuiz._id, sortOrder: 0 },
    { $set: { quiz: demoQuiz._id, prompt: 'Which runtime executes JavaScript on the server?', type: 'MCQ', options: ['Node.js', 'CSS'], correctAnswer: 'Node.js', points: 1, version: 1, source: 'MANUAL', sortOrder: 0 } },
    { upsert: true, returnDocument: 'after' }
  );
  await QuizQuestion.findOneAndUpdate(
    { quiz: demoQuiz._id, sortOrder: 1 },
    { $set: { quiz: demoQuiz._id, prompt: 'Briefly describe one benefit of TypeScript.', type: 'SHORT_ANSWER', options: [], correctAnswer: '', points: 2, version: 1, source: 'MANUAL', sortOrder: 1 } },
    { upsert: true, returnDocument: 'after' }
  );

  const existingMat = await LearningMaterial.findOne({ lesson: lesson1._id, title: 'Express + TS Starter Guide' });
  if (!existingMat) {
    await LearningMaterial.create({
      course: webCourse._id,
      module: mod1._id,
      lesson: lesson1._id,
      title: 'Express + TS Starter Guide',
      type: 'LINK',
      url: 'https://expressjs.com/',
    });
  }

  // 5. Batch, Teacher Assignment & Enrollment
  const batch1 = await Batch.findOneAndUpdate(
    { course: webCourse._id, name: 'Batch 01 — Dec 2026' },
    {
      $setOnInsert: {
        course: webCourse._id,
        name: 'Batch 01 — Dec 2026',
        teachers: [teacher1._id],
        schedule: {
          startDate: new Date('2026-12-22T00:00:00Z'),
          days: ['Mon', 'Wed', 'Fri'],
          timeSlot: '19:00-21:00',
          timezone: 'Asia/Karachi',
        },
        enrolledStudents: [student1._id],
        capacity: 40,
        status: 'ACTIVE',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await CourseTeacherAssignment.findOneAndUpdate(
    { course: webCourse._id, teacher: teacher1._id, batch: batch1._id },
    {
      $setOnInsert: {
        course: webCourse._id,
        teacher: teacher1._id,
        batch: batch1._id,
        assignedBy: admin._id,
        isActive: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const app1 = await AdmissionApplication.findOneAndUpdate(
    { applicationId: 'TA-2026-SEED0001' },
    {
      $setOnInsert: {
        applicationId: 'TA-2026-SEED0001',
        user: student1._id,
        course: webCourse._id,
        applicantSnapshot: {
          fullName: student1.name,
          mobile: '00000000001',
          email: student1.email,
          city: 'Demo City',
          educationLevel: 'bachelors',
          institutionName: 'Demo Institute',
          passingYear: 2025,
          learningGoal: 'Practice full-stack web development in a demo environment.',
          consent: true,
        },
        status: 'APPROVED',
        reviewNotes: 'Approved during initial seed.',
        reviewedBy: admin._id,
        reviewedAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await AdmissionApplication.findOneAndUpdate(
    { applicationId: 'TA-2026-SEED0002' },
    {
      $setOnInsert: {
        applicationId: 'TA-2026-SEED0002',
        user: student2._id,
        course: aiCourse._id,
        applicantSnapshot: {
          fullName: student2.name,
          mobile: '00000000002',
          email: student2.email,
          city: 'Sample City',
          educationLevel: 'intermediate',
          institutionName: 'Sample Institute',
          passingYear: 2026,
          learningGoal: 'Start a career in modern web development.',
          consent: true,
        },
        status: 'PENDING_REVIEW',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await Enrollment.findOneAndUpdate(
    { student: student1._id, course: webCourse._id },
    {
      $setOnInsert: {
        student: student1._id,
        course: webCourse._id,
        batch: batch1._id,
        application: app1._id,
        status: 'ACTIVE',
        activatedBy: admin._id,
        activatedAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  // 6. Mentors, Workshops, FAQs, Settings & Notification
  const mentor =
    (await Mentor.findOne({ name: 'Demo Mentor' })) ||
    (await Mentor.create({
      name: 'Demo Mentor',
      bio: 'Sample mentor profile for local LMS demonstrations.',
      expertise: ['JavaScript', 'Web Development'],
      availability: 'available',
    }));

  const existingWorkshop = await Workshop.findOne({ title: 'Intro to RAG & Gemini APIs' });
  if (!existingWorkshop) {
    await Workshop.create({
      title: 'Intro to RAG & Gemini APIs',
      description: 'Live walkthrough building a grounded FAQ assistant with Pinecone.',
      schedule: {
        startDate: new Date('2026-12-27T14:00:00Z'),
        timeSlot: '19:00-21:00',
        timezone: 'Asia/Karachi',
      },
      format: 'online',
      mentor: mentor._id,
      isPublished: true,
    });
  }

  const existingFaq = await FAQ.findOne({ question: 'How do I enroll in a course?' });
  if (!existingFaq) {
    await FAQ.create({
      question: 'How do I enroll in a course?',
      answer: 'Open the Register page, choose an open course, complete the 6-step form, and submit for admin review.',
      category: 'Admissions',
    });
  }

  await AcademySettings.findOneAndUpdate(
    { key: 'default' },
    {
      $setOnInsert: {
        key: 'default',
        admissionsOpen: true,
        publicFaqWidgetEnabled: true,
        publicFaqContext: 'Talento Academy offers hands-on Web Development and Applied AI cohorts.',
        updatedBy: admin._id,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const existingNotif = await Notification.findOne({ recipient: student1._id, type: 'ENROLLMENT_ACTIVE' });
  if (!existingNotif) {
    await Notification.create({
      recipient: student1._id,
      type: 'ENROLLMENT_ACTIVE',
      title: 'Welcome to Talento Academy',
      message: 'Your enrollment in Full-Stack Web Development (Batch 01) is now active.',
    });
  }

  console.log('[seed] Done! Seeded demo accounts (teachers pre-activated for convenience), courses, curriculum, mixed quiz, batch, admissions, enrollment, mentor, workshop, FAQ, and settings.');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
