import { z } from 'zod'

export const analyzeResumeBodySchema = z
  .object({
    targetRole: z.string().trim().max(80).optional().default(''),
  })
  .optional()
  .default({})

export const analysisIdParamSchema = z.object({
  analysisId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{4,80}$/, 'Invalid resume analysis ID'),
})

export const matchJobBodySchema = z.object({
  analysisId: z.string().trim().max(80).optional(),
  targetRole: z.string().trim().max(80).optional().default(''),
  jobDescription: z
    .string({ required_error: 'Job description is required' })
    .trim()
    .min(20, 'Job description must be at least 20 characters')
    .max(6000, 'Job description must not exceed 6,000 characters'),
  resumeFacts: z
    .object({
      technicalSkills: z.array(z.string()).optional().default([]),
      softSkills: z.array(z.string()).optional().default([]),
      projects: z.array(z.string()).optional().default([]),
    })
    .optional(),
  resumeText: z.string().max(12000).optional().default(''),
})
