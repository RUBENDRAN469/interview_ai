import { z } from 'zod'

export const COPILOT_MODES = [
  'explain_question',
  'hint',
  'explain_concept',
  'approach',
  'examples',
  'key_topics',
  'follow_up',
]

export const ANSWER_FRAMEWORKS = [
  'auto',
  'star',
  'technical',
  'coding',
  'system_design',
]

export const copilotChatBodySchema = z.object({
  mode: z.enum(COPILOT_MODES).default('follow_up'),
  message: z
    .string({ required_error: 'A message or question is required.' })
    .trim()
    .min(2, 'Message must be at least 2 characters.')
    .max(1500, 'Message cannot exceed 1500 characters.'),
  questionContext: z
    .object({
      questionPrompt: z.string().trim().max(1000).optional(),
      category: z.string().trim().max(80).optional(),
      difficulty: z.string().trim().max(40).optional(),
      role: z.string().trim().max(120).optional(),
      experience: z.string().trim().max(80).optional(),
      language: z.enum(['English', 'Tamil', 'Hindi']).optional(),
    })
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(1500),
      })
    )
    .max(10)
    .optional(),
})

export const copilotExplainBodySchema = z.object({
  topic: z
    .string({ required_error: 'Technical topic is required.' })
    .trim()
    .min(1, 'Topic must not be empty.')
    .max(120, 'Topic cannot exceed 120 characters.'),
  questionContext: z.string().trim().max(800).optional().default(''),
  role: z.string().trim().max(120).optional().default('Software Engineer'),
  level: z
    .enum(['Beginner', 'Intermediate', 'Advanced'])
    .optional()
    .default('Intermediate'),
})

export const copilotAnswerPlanBodySchema = z.object({
  questionPrompt: z
    .string({ required_error: 'Interview question prompt is required.' })
    .trim()
    .min(5, 'Question prompt must be at least 5 characters.')
    .max(1000, 'Question prompt cannot exceed 1000 characters.'),
  questionCategory: z
    .enum([
      'HR',
      'Technical',
      'Behavioural',
      'Coding',
      'System Design',
      'Mixed',
      'Resume-Based',
      'Project-Related',
      'Scenario-Based',
    ])
    .optional()
    .default('Technical'),
  framework: z.enum(ANSWER_FRAMEWORKS).optional().default('auto'),
  role: z.string().trim().max(120).optional().default('Software Engineer'),
  experience: z.string().trim().max(80).optional().default('Fresher'),
  candidateNotes: z.string().trim().max(1500).optional().default(''),
})

export const copilotRecommendationsQuerySchema = z.object({
  range: z.enum(['7d', '30d', '90d', 'all']).optional().default('all'),
  category: z
    .enum([
      'all',
      'HR',
      'Technical',
      'Behavioural',
      'Coding',
      'System Design',
      'Mixed',
    ])
    .optional()
    .default('all'),
})
