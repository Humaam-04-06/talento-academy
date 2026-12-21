import { Course, ICourse } from '../../../models/Course.model';
import { FAQ } from '../../../models/FAQ.model';
import { Mentor } from '../../../models/Mentor.model';
import { Workshop } from '../../../models/Workshop.model';

export interface PublicCourseRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  level: ICourse['level'];
  duration: string;
  outcomes: string[];
  prerequisites: string[];
  admissionOpen: boolean;
}

const APPROVED_STATUSES = new Set(['APPROVED', 'PUBLISHED', 'approved', 'published']);

function isAdmissionOpen(course: ICourse & { admissionOpen?: boolean; status?: string }): boolean {
  if (course.status && course.status !== 'PUBLISHED') {
    return false;
  }
  if (course.admissionOpen === false) {
    return false;
  }
  return course.isPublished === true;
}

function hasExplicitPublicFlag(doc: Record<string, unknown>): boolean {
  return (
    'isApproved' in doc ||
    'approved' in doc ||
    'isPublished' in doc ||
    'status' in doc
  );
}

function isAdminApprovedPublicRecord(doc: Record<string, unknown>): boolean {
  if (doc.isPrivate === true || doc.private === true) {
    return false;
  }

  if (!hasExplicitPublicFlag(doc)) {
    // FAQ and Mentor collections are the academy public-knowledge records.
    // Documents without a private flag are treated as Admin-published public content.
    return true;
  }

  if (doc.isApproved === false || doc.approved === false || doc.isPublished === false) {
    return false;
  }

  if (typeof doc.status === 'string' && !APPROVED_STATUSES.has(doc.status)) {
    return false;
  }

  return (
    doc.isApproved === true ||
    doc.approved === true ||
    doc.isPublished === true ||
    (typeof doc.status === 'string' && APPROVED_STATUSES.has(doc.status))
  );
}

export async function listPublishedOpenCourses(): Promise<PublicCourseRecord[]> {
  const courses = await Course.find({
    isPublished: true,
    admissionOpen: true,
    status: 'PUBLISHED',
  }).lean();

  return courses
    .filter((course) => isAdmissionOpen(course as ICourse & { admissionOpen?: boolean; status?: string }))
    .map((course) => ({
      id: String(course._id),
      title: course.title,
      description: course.description,
      category: course.category,
      level: course.level,
      duration: course.duration,
      outcomes: course.outcomes ?? [],
      prerequisites: course.prerequisites ?? [],
      admissionOpen: true,
    }));
}

export async function listPublicFaqs() {
  const faqs = await FAQ.find().lean();
  return faqs
    .filter((faq) => isAdminApprovedPublicRecord(faq as unknown as Record<string, unknown>))
    .map((faq) => ({
      id: String(faq._id),
      question: String(faq.question ?? ''),
      answer: String(faq.answer ?? ''),
      category: String(faq.category ?? 'General'),
    }));
}

export async function listPublicWorkshops() {
  const workshops = await Workshop.find({ isPublished: true }).lean();
  return workshops.map((workshop) => ({
    id: String(workshop._id),
    title: workshop.title,
    description: workshop.description,
    format: workshop.format,
  }));
}

export async function listPublicMentors() {
  const mentors = await Mentor.find().lean();
  return mentors
    .filter((mentor) => isAdminApprovedPublicRecord(mentor as unknown as Record<string, unknown>))
    .map((mentor) => ({
      id: String(mentor._id),
      name: String(mentor.name ?? ''),
      bio: String(mentor.bio ?? ''),
      expertise: Array.isArray(mentor.expertise) ? mentor.expertise.map(String) : [],
    }));
}
