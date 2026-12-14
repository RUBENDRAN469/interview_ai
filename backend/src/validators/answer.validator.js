import { z } from 'zod'
import {
  ALLOWED_LANGUAGES,
  ALLOWED_PERSONALITIES,
  DIFFICULTY_LEVELS,
  INTERVIEW_TYPES,
} from './interview.validator.js'

export const QUESTION_CATEGORIES = [
  ...INTERVIEW_TYPES,
  'Resume-Based',
  'Project-Related',
  'Scenario-Based',
]

const ID_PATTERN = /^[a-zA-Z0-9_-]{4,80}$/

export const interviewIdParamSchema = z.object({
  interviewId: z
    .string()
    .trim()
    .regex(
      ID_PATTERN,
      'Interview ID must be 4-80 alphanumeric, underscore, or hyphen characters'
    ),
})

export const evaluateAnswerParamsSchema = z.object({
  interviewId: z
    .string()
    .trim()
    .regex(
      ID_PATTERN,
      'Interview ID must be 4-80 alphanumeric, underscore, or hyphen characters'
    ),
  answerId: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9_-]{2,80}$/,
      'Answer ID must be 2-80 alphanumeric, underscore, or hyphen characters'
    ),
})

export const evaluationDetailParamsSchema = z.object({
  interviewId: z
    .string()
    .trim()
    .regex(
      ID_PATTERN,
      'Interview ID must be 4-80 alphanumeric, underscore, or hyphen characters'
    ),
  evaluationId: z
    .string()
    .trim()
    .regex(
      ID_PATTERN,
      'Evaluation ID must be 4-80 alphanumeric, underscore, or hyphen characters'
    ),
})

export const evaluateAnswerBodySchema = z
  .object({
    role: z.string().trim().min(2).max(80).optional(),
    experience: z.string().trim().min(2).max(40).optional(),
    category: z.enum(QUESTION_CATEGORIES).optional(),
    difficulty: z.enum(DIFFICULTY_LEVELS).optional(),
    language: z.enum(ALLOWED_LANGUAGES).optional(),
    personality: z.enum(ALLOWED_PERSONALITIES).optional(),
    forceReevaluate: z.boolean().optional().default(false),
  })
  .optional()
  .default({})

export const generateQuestionsBodySchema = z.object({
  role: z.string().trim().min(2).max(80),
  experience: z.string().trim().min(2).max(40).default('Intermediate'),
  interviewType: z.enum(INTERVIEW_TYPES).default('Technical'),
  difficulty: z.enum(DIFFICULTY_LEVELS).default('Medium'),
  questionCount: z.number().int().min(1).max(20).optional().default(5),
  language: z.enum(ALLOWED_LANGUAGES).optional().default('English'),
  personality: z
    .enum(ALLOWED_PERSONALITIES)
    .optional()
    .default('Professional Recruiter'),
  jobDescription: z.string().trim().max(4000).optional().default(''),
  analysisId: z.string().trim().max(80).optional(),
  resumeAnalysis: z
    .object({
      extractedFacts: z.record(z.any()).optional(),
    })
    .nullable()
    .optional(),
})

export const followUpBodySchema = z.object({
  questionPrompt: z.string().trim().min(2).max(1000),
  answerText: z.string().trim().min(1).max(10000),
  previousQuestions: z.array(z.string().trim().max(1000)).max(25).optional().default([]),
  currentQuestionNumber: z.number().int().min(1).max(50).optional().default(1),
  totalQuestions: z.number().int().min(1).max(50).optional().default(5),
  remainingMinutes: z.number().min(0).max(120).optional().default(15),
  role: z.string().trim().max(80).optional(),
  experience: z.string().trim().max(40).optional(),
  category: z.enum(QUESTION_CATEGORIES).optional(),
  difficulty: z.enum(DIFFICULTY_LEVELS).optional(),
  language: z.enum(ALLOWED_LANGUAGES).optional(),
  personality: z.enum(ALLOWED_PERSONALITIES).optional(),
})

export const submitAnswerSchema = z.object({
  questionId: z
    .string({ required_error: 'questionId is required' })
    .trim()
    .min(1, 'questionId is required')
    .max(80, 'questionId is too long'),
  questionNumber: z
    .number({ invalid_type_error: 'questionNumber must be a number' })
    .int()
    .min(1)
    .max(50),
  questionPrompt: z
    .string({ required_error: 'questionPrompt is required' })
    .trim()
    .min(1, 'questionPrompt is required')
    .max(1000, 'questionPrompt is too long'),
  category: z.enum(QUESTION_CATEGORIES).optional(),
  role: z.string().trim().max(80).optional(),
  experience: z.string().trim().max(40).optional(),
  difficulty: z.enum(DIFFICULTY_LEVELS).optional(),
  answerText: z
    .string({ required_error: 'Answer text is required' })
    .trim()
    .min(1, 'Answer text cannot be empty')
    .max(10000, 'Answer text must not exceed 10,000 characters'),
  inputMethod: z.enum(['voice', 'text', 'mixed']).optional().default('text'),
  recordingDurationSeconds: z
    .number({ invalid_type_error: 'recordingDurationSeconds must be a number' })
    .min(0)
    .max(3600)
    .optional()
    .default(0),
  totalQuestions: z
    .number({ invalid_type_error: 'totalQuestions must be a number' })
    .int()
    .min(1)
    .max(50)
    .optional(),
})

export const progressQuerySchema = z.object({
  totalQuestions: z.coerce.number().int().min(1).max(50).optional(),
})
