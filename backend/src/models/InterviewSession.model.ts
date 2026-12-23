import mongoose, { Document, Schema, Types } from 'mongoose';

export type InterviewSessionStatus = 'IN_PROGRESS' | 'COMPLETED';
export type InterviewLanguage = 'en' | 'ur';

export interface IInterviewTurn {
  role: 'assistant' | 'student';
  content: string;
  kind?: 'question' | 'answer' | 'instruction' | 'off_topic' | 'system';
  questionNumber?: number;
  createdAt: Date;
}

export interface IInterviewAnswerRecord {
  questionNumber: number;
  question: string;
  answer: string;
  quality?: 'strong' | 'partial' | 'weak';
  feedback?: string;
}

export interface IInterviewSession extends Document {
  student: Types.ObjectId;
  interviewType: 'technical' | 'behavioral' | 'mixed';
  role: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  language: InterviewLanguage;
  status: InterviewSessionStatus;
  questionCount: number;
  answeredCount: number;
  currentQuestion: string;
  turns: IInterviewTurn[];
  answers: IInterviewAnswerRecord[];
  result?: {
    totalScore: number;
    maximumScore: number;
    overallEvaluation: string;
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    practiceAreas: string[];
    weakAnswers: Array<{ question: string; answer: string; feedback: string }>;
  };
  createdAt: Date;
  updatedAt: Date;
}

const interviewSessionSchema = new Schema<IInterviewSession>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    interviewType: { type: String, enum: ['technical', 'behavioral', 'mixed'], required: true },
    role: { type: String, required: true, trim: true },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true },
    language: { type: String, enum: ['en', 'ur'], default: 'en' },
    status: { type: String, enum: ['IN_PROGRESS', 'COMPLETED'], default: 'IN_PROGRESS', index: true },
    questionCount: { type: Number, default: 20 },
    answeredCount: { type: Number, default: 0 },
    currentQuestion: { type: String, default: '' },
    turns: [
      {
        role: { type: String, enum: ['assistant', 'student'], required: true },
        content: { type: String, required: true },
        kind: { type: String },
        questionNumber: { type: Number },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    answers: [
      {
        questionNumber: { type: Number, required: true },
        question: { type: String, required: true },
        answer: { type: String, required: true },
        quality: { type: String, enum: ['strong', 'partial', 'weak'] },
        feedback: { type: String },
      },
    ],
    result: {
      totalScore: Number,
      maximumScore: Number,
      overallEvaluation: String,
      strengths: [String],
      weaknesses: [String],
      suggestions: [String],
      practiceAreas: [String],
      weakAnswers: [
        {
          question: String,
          answer: String,
          feedback: String,
        },
      ],
    },
  },
  { timestamps: true }
);

export const InterviewSession = mongoose.model<IInterviewSession>('InterviewSession', interviewSessionSchema);
