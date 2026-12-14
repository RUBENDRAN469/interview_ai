import { z } from 'zod'
import { ALLOWED_LANGUAGES } from './interview.validator.js'

const ID_PATTERN = /^[a-zA-Z0-9_-]{4,80}$/

export const voiceSessionIdParamSchema = z.object({
  sessionId: z
    .string()
    .trim()
    .regex(ID_PATTERN, 'Invalid voice session identifier'),
})

export const createVoiceSessionSchema = z.object({
  mode: z.enum(['practice', 'interview']).default('practice'),
  prompt: z
    .string({ required_error: 'Practice or interview prompt is required' })
    .trim()
    .min(5, 'Prompt must be at least 5 characters')
    .max(1000, 'Prompt must not exceed 1000 characters'),
  targetDurationSeconds: z
    .number({ invalid_type_error: 'targetDurationSeconds must be a number' })
    .int()
    .min(30)
    .max(3600)
    .default(60),
  interviewId: z.string().trim().max(80).optional().nullable(),
  language: z.enum(ALLOWED_LANGUAGES).optional().default('English'),
  thresholds: z
    .object({
      silenceVolumeThreshold: z.number().min(0.01).max(0.5).default(0.06),
      significantPauseMinMs: z.number().int().min(400).max(10000).default(1200),
      longPauseMinMs: z.number().int().min(800).max(20000).default(2500),
    })
    .optional(),
})

const pauseIntervalSchema = z
  .object({
    type: z.enum(['speaking', 'silence']),
    startSec: z.number().min(0).max(7200),
    endSec: z.number().min(0).max(7200),
    durationMs: z.number().min(0).max(7200000),
    isSignificantPause: z.boolean().optional().default(false),
    isLongPause: z.boolean().optional().default(false),
  })
  .refine((item) => item.endSec >= item.startSec, {
    message: 'Pause timeline interval endSec must be >= startSec',
  })

const fillerItemSchema = z.object({
  phrase: z.string().trim().min(1).max(40),
  count: z.number().int().min(0).max(1000),
})

export const submitVoiceResultsSchema = z
  .object({
    transcript: z
      .string()
      .max(15000, 'Transcript must not exceed 15,000 characters')
      .default(''),
    totalDurationSeconds: z.number().min(0).max(7200),
    speakingDurationSeconds: z.number().min(0).max(7200),
    silenceDurationSeconds: z.number().min(0).max(7200),
    totalWords: z.number().int().min(0).max(10000),
    wpm: z.number().min(0).max(450),
    wpmSamples: z.array(z.number().min(0).max(450)).max(240).optional().default([]),
    wpmVariation: z.number().min(0).max(300).optional().default(0),
    totalFillerCount: z.number().int().min(0).max(5000),
    fillerFrequencyPer100Words: z.number().min(0).max(100),
    fillerBreakdown: z.array(fillerItemSchema).max(20).optional().default([]),
    significantPauses: z.number().int().min(0).max(1000),
    longPauses: z.number().int().min(0).max(1000),
    averagePauseDurationSeconds: z.number().min(0).max(600),
    pauseTimeline: z.array(pauseIntervalSchema).max(500).optional().default([]),
    rawAudio: z.undefined().optional(),
    audioBlob: z.undefined().optional(),
    audioBase64: z.undefined().optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    // Reject impossible or inconsistent metrics
    if (val.speakingDurationSeconds > val.totalDurationSeconds + 1.5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['speakingDurationSeconds'],
        message: 'speakingDurationSeconds cannot exceed totalDurationSeconds',
      })
    }

    if (val.silenceDurationSeconds > val.totalDurationSeconds + 1.5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['silenceDurationSeconds'],
        message: 'silenceDurationSeconds cannot exceed totalDurationSeconds',
      })
    }

    if (val.longPauses > val.significantPauses) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['longPauses'],
        message: 'longPauses cannot exceed significantPauses',
      })
    }

    if (val.totalWords === 0 && val.wpm > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['wpm'],
        message: 'wpm must be 0 when totalWords is 0',
      })
    }

    if (val.totalWords > 0 && val.totalFillerCount > val.totalWords) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['totalFillerCount'],
        message: 'totalFillerCount cannot exceed totalWords',
      })
    }
  })
