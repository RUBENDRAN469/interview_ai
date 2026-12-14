import { z } from 'zod'

export const EXPERIENCE_LEVELS = ['Fresher', 'Junior', 'Intermediate', 'Senior']

export const INTERVIEW_TYPES = [
  'HR',
  'Technical',
  'Behavioural',
  'Coding',
  'System Design',
  'Mixed',
]

export const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard', 'Expert']

export const ALLOWED_DURATIONS = [10, 20, 30, 45]

export const ALLOWED_QUESTION_COUNTS = [5, 10, 15, 20]

export const ALLOWED_LANGUAGES = ['English', 'Tamil', 'Hindi']

export const ALLOWED_PERSONALITIES = [
  'Friendly Mentor',
  'Professional Recruiter',
  'Strict Technical Interviewer',
  'Supportive Coach',
  'Friendly',
  'Professional',
  'Strict',
]

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024
export const MAX_JOB_DESCRIPTION_LENGTH = 4000

const resumeMetadataSchema = z
  .object({
    fileName: z
      .string()
      .trim()
      .min(1, 'Resume file name is required')
      .max(255, 'Resume file name is too long')
      .refine(
        (name) => /\.(pdf|docx)$/i.test(name),
        'Only PDF and DOCX resume files are accepted'
      ),
    fileSizeBytes: z
      .number({ invalid_type_error: 'Resume file size must be a number' })
      .int()
      .positive('Resume file cannot be empty')
      .max(MAX_RESUME_SIZE_BYTES, 'Resume file size must not exceed 5 MB'),
    mimeType: z.string().trim().max(150).optional().default(''),
  })
  .nullable()
  .optional()

export const configureInterviewSchema = z.object({
  role: z
    .string({ required_error: 'Job role is required' })
    .trim()
    .min(2, 'Job role must be at least 2 characters')
    .max(80, 'Job role must not exceed 80 characters')
    .refine(
      (val) => val.toLowerCase() !== 'custom role',
      'Please specify a custom job role name'
    )
    .refine(
      (val) => /[a-zA-Z0-9]/.test(val),
      'Job role must include alphanumeric characters'
    ),
  experience: z.enum(EXPERIENCE_LEVELS, {
    errorMap: () => ({
      message: `Experience must be one of: ${EXPERIENCE_LEVELS.join(', ')}`,
    }),
  }),
  interviewType: z.enum(INTERVIEW_TYPES, {
    errorMap: () => ({
      message: `Interview type must be one of: ${INTERVIEW_TYPES.join(', ')}`,
    }),
  }),
  difficulty: z.enum(DIFFICULTY_LEVELS, {
    errorMap: () => ({
      message: `Difficulty must be one of: ${DIFFICULTY_LEVELS.join(', ')}`,
    }),
  }),
  duration: z
    .number({ invalid_type_error: 'Duration must be a number' })
    .int()
    .refine((val) => ALLOWED_DURATIONS.includes(val), {
      message: `Duration must be one of: ${ALLOWED_DURATIONS.join(', ')} minutes`,
    }),
  questionCount: z
    .number({ invalid_type_error: 'Question count must be a number' })
    .int()
    .refine((val) => ALLOWED_QUESTION_COUNTS.includes(val), {
      message: `Question count must be one of: ${ALLOWED_QUESTION_COUNTS.join(', ')}`,
    }),
  language: z.enum(ALLOWED_LANGUAGES, {
    errorMap: () => ({
      message: `Language must be one of: ${ALLOWED_LANGUAGES.join(', ')}`,
    }),
  }),
  personality: z.enum(ALLOWED_PERSONALITIES, {
    errorMap: () => ({
      message: `Personality must be one of: ${ALLOWED_PERSONALITIES.join(', ')}`,
    }),
  }),
  jobDescription: z
    .string()
    .trim()
    .max(
      MAX_JOB_DESCRIPTION_LENGTH,
      `Job description must not exceed ${MAX_JOB_DESCRIPTION_LENGTH} characters`
    )
    .optional()
    .default(''),
  resume: resumeMetadataSchema,
})
