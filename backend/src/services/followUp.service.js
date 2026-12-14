import crypto from 'node:crypto'
import { z } from 'zod'
import { ApiError } from '../utils/ApiError.js'
import { aiService as defaultAiService } from './ai/aiService.js'
import { extractJsonObject } from './aiEvaluation.service.js'
import { resolvePersonalityProfile } from './personalityProfiles.js'

const followUpResponseSchema = z.object({
  shouldAskFollowUp: z.boolean(),
  followUpQuestion: z.string().trim().min(5).max(800).nullable().optional(),
  difficultyAdjustment: z
    .enum(['easier', 'same', 'harder'])
    .optional()
    .default('same'),
  reason: z.string().trim().min(5).max(400),
  languageSupported: z.boolean().optional().default(true),
})

function sanitize(str, maxLen = 600) {
  return String(str || '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen)
}

export async function generateAdaptiveFollowUp(
  {
    interviewId,
    questionPrompt,
    answerText,
    previousQuestions = [],
    currentQuestionNumber = 1,
    totalQuestions = 5,
    remainingMinutes = 15,
    role = 'Software Engineer',
    experience = 'Intermediate',
    category = 'Technical',
    difficulty = 'Medium',
    language = 'English',
    personality = 'Professional Recruiter',
  },
  { aiClient = defaultAiService } = {}
) {
  // Respect configured duration & question limits before calling AI
  if (remainingMinutes <= 1 || currentQuestionNumber >= totalQuestions) {
    return {
      interviewId,
      shouldAskFollowUp: false,
      followUpQuestion: null,
      difficultyAdjustment: 'same',
      reason:
        remainingMinutes <= 1
          ? 'Remaining interview duration is too short for an adaptive follow-up.'
          : 'Configured question limit reached; no follow-up needed.',
      isAiGenerated: false,
      personality: resolvePersonalityProfile(personality).id,
      language,
    }
  }

  if (!aiClient.isConfigured()) {
    throw new ApiError(
      503,
      'Adaptive follow-up generation requires a configured AI provider.',
      'AI_NOT_CONFIGURED'
    )
  }

  const profile = resolvePersonalityProfile(personality)

  const systemPrompt = [
    'You are an adaptive interviewer for InterviewIQ AI.',
    `Personality: ${profile.id}. ${profile.toneInstruction}`,
    `Follow-up style: ${profile.followUpStyle}`,
    `Language: ${language}. Keep technical terms clear.`,
    'Analyze the candidate answer and decide whether ONE concise follow-up is helpful (for clarification, incomplete reasoning, or deepening an accurate answer).',
    'Never repeat any question from previousQuestions.',
    'If the answer is already comprehensive and no follow-up adds value, set shouldAskFollowUp: false and followUpQuestion: null.',
    'Return strict JSON ONLY:',
    JSON.stringify({
      shouldAskFollowUp: true,
      followUpQuestion: '...',
      difficultyAdjustment: 'easier | same | harder',
      reason: '...',
      languageSupported: true,
    }),
  ].join('\n')

  const userPrompt = JSON.stringify({
    role,
    experience,
    category,
    difficulty,
    currentQuestion: questionPrompt,
    candidateAnswer: answerText.slice(0, 4000),
    previousQuestions: previousQuestions.slice(0, 15),
  })

  const completion = await aiClient.generateCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.3,
  })

  const parsedJson = extractJsonObject(completion.rawText)
  const validated = followUpResponseSchema.safeParse(parsedJson)

  if (!validated.success) {
    throw new ApiError(
      502,
      'AI provider returned a malformed follow-up response.',
      'AI_MALFORMED_RESPONSE'
    )
  }

  const data = validated.data
  const cleanQuestion = data.followUpQuestion
    ? sanitize(data.followUpQuestion, 800)
    : null

  // Guard against repeating an exact previous question
  const normalizedPrevious = new Set(
    previousQuestions.map((q) => String(q).trim().toLowerCase())
  )
  const isDuplicate =
    Boolean(cleanQuestion) &&
    (normalizedPrevious.has(cleanQuestion.toLowerCase()) ||
      cleanQuestion.toLowerCase() === questionPrompt.trim().toLowerCase())

  if (!data.shouldAskFollowUp || !cleanQuestion || isDuplicate) {
    return {
      interviewId,
      shouldAskFollowUp: false,
      followUpQuestion: null,
      difficultyAdjustment: 'same',
      reason: isDuplicate
        ? 'Skipped duplicate follow-up question.'
        : sanitize(data.reason, 400),
      isAiGenerated: true,
      provider: completion.provider || aiClient.getStatus().provider,
      personality: profile.id,
      language,
    }
  }

  return {
    interviewId,
    shouldAskFollowUp: true,
    followUpQuestion: {
      id: `followup_${crypto.randomUUID().slice(0, 8)}`,
      prompt: cleanQuestion,
      category,
      difficultyAdjustment: data.difficultyAdjustment,
      isFollowUp: true,
      isAiGenerated: true,
    },
    difficultyAdjustment: data.difficultyAdjustment,
    reason: sanitize(data.reason, 400),
    isAiGenerated: true,
    languageSupported: data.languageSupported,
    provider: completion.provider || aiClient.getStatus().provider,
    personality: profile.id,
    language,
  }
}
