import { z } from 'zod'
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_TYPES,
} from './interview.validator.js'

export const getQuestionsQuerySchema = z.object({
  category: z.enum(INTERVIEW_TYPES).optional().default('Technical'),
  difficulty: z.enum(DIFFICULTY_LEVELS).optional(),
  role: z.string().trim().max(80).optional().default('Software Engineer'),
  count: z.coerce.number().int().min(1).max(20).optional().default(5),
})
