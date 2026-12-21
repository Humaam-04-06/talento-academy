import type { AssessmentStore } from '../../assessment/assessment.service';
import type { GeneratedAssessmentQuestion } from '../../assessment/assessment.types';
import type { InterviewQuestionSetStore } from '../../interview/interview.service';
import type { GeneratedInterviewQuestion } from '../../interview/interview.types';

const assessmentStore = new Map<string, GeneratedAssessmentQuestion[]>();
const interviewStore = new Map<string, GeneratedInterviewQuestion[]>();

export const memoryAssessmentStore: AssessmentStore = {
  async save(assessmentId, questions) {
    assessmentStore.set(assessmentId, questions);
  },
  async get(assessmentId) {
    return assessmentStore.get(assessmentId) ?? null;
  },
};

export const memoryInterviewStore: InterviewQuestionSetStore = {
  async save(interviewId, questions) {
    interviewStore.set(interviewId, questions);
  },
  async get(interviewId) {
    return interviewStore.get(interviewId) ?? null;
  },
};
