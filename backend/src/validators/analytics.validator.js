import { z } from 'zod'
import { DIFFICULTY_LEVELS, INTERVIEW_TYPES } from './interview.validator.js'

export const TIME_RANGES = ['7d', '30d', '90d', 'all']

export const analyticsFilterQuerySchema = z.object({
  range: z.enum(TIME_RANGES).optional().default('all'),
  category: z
    .enum(['all', ...INTERVIEW_TYPES])
    .optional()
    .default('all'),
  difficulty: z
    .enum(['all', ...DIFFICULTY_LEVELS])
    .optional()
    .default('all'),
})

export const activityIdParamSchema = z.object({
  activityId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{3,80}$/, 'Invalid activity identifier'),
})

export const toggleActivityBodySchema = z.object({
  completed: z.boolean({ required_error: 'completed boolean is required' }),
})

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
})
