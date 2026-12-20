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

function isAdmissionOpen(course: ICourse & { admissionOpen?: boolean; status?: string }): boolean {
  if (course.status && course.status !== 'PUBLISHED') {
    return false;
  }
  if (course.admissionOpen === false) {
    return false;
  }
  return course.isPublished === true;
}

export async function listPublishedOpenCourses(): Promise<PublicCourseRecord[]> {
  const courses = await Course.find({ isPublished: true }).lean();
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
  return faqs.map((faq) => ({
    id: String(faq._id),
    question: faq.question,
    answer: faq.answer,
    category: faq.category,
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
  return mentors.map((mentor) => ({
    id: String(mentor._id),
    name: mentor.name,
    bio: mentor.bio,
    expertise: mentor.expertise ?? [],
  }));
}
