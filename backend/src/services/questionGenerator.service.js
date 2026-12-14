import crypto from 'node:crypto'
import { z } from 'zod'
import { ApiError } from '../utils/ApiError.js'
import { aiService as defaultAiService } from './ai/aiService.js'
import { extractJsonObject } from './aiEvaluation.service.js'
import { resolvePersonalityProfile } from './personalityProfiles.js'

const GENERATED_CATEGORIES = [
  'Resume-Based',
  'Technical',
  'Project-Related',
  'Behavioural',
  'Scenario-Based',
]

const generatedQuestionSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  questionText: z.string().trim().min(10).max(1000),
  category: z.enum(GENERATED_CATEGORIES),
  difficulty: z.enum(['Easy', 'Medium', 'Hard', 'Expert']),
  reasonForAsking: z.string().trim().min(5).max(500),
  relatedResumeItem: z.string().trim().max(200).nullable().optional(),
  evaluationCriteria: z.array(z.string().trim().min(2)).min(2).max(5),
})

const generatedSetSchema = z.object({
  languageSupported: z.boolean().optional().default(true),
  fallbackLanguageNotice: z.string().trim().max(300).nullable().optional(),
  questions: z.array(generatedQuestionSchema).min(1).max(20),
})

function sanitize(str, maxLen = 600) {
  return String(str || '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen)
}

export async function generatePersonalizedQuestions(
  {
    role,
    experience,
    interviewType,
    difficulty,
    questionCount = 5,
    language = 'English',
    personality = 'Professional Recruiter',
    jobDescription = '',
    resumeAnalysis = null,
  },
  { aiClient = defaultAiService } = {}
) {
  if (!aiClient.isConfigured()) {
    throw new ApiError(
      503,
      'Personalized AI question generation requires a configured AI provider (AI_PROVIDER and AI_API_KEY). Demo questions remain available separately.',
      'AI_NOT_CONFIGURED'
    )
  }

  const profile = resolvePersonalityProfile(personality)
  const facts = resumeAnalysis?.extractedFacts || null

  const systemPrompt = [
    'You are an expert technical interview designer for InterviewIQ AI.',
    `Interviewer Personality: ${profile.id}. ${profile.toneInstruction}`,
    `Language requirement: Generate all questionText, reasonForAsking, and evaluationCriteria in ${language} while keeping standard technical terms (e.g., REST API, React, SQL, Docker) recognizable.`,
    'If you cannot reliably generate natural phrasing in the requested language, respond in English and set languageSupported: false with a concise fallbackLanguageNotice.',
    'Generate a balanced set across: Resume-Based, Technical, Project-Related, Behavioural, and Scenario-Based.',
    'CRITICAL: Any Resume-Based or Project-Related question MUST reference ONLY skills, projects, or experience actually present in the provided extracted resume facts. Never invent candidate qualifications.',
    'Respond with valid JSON ONLY matching:',
    JSON.stringify({
      languageSupported: true,
      fallbackLanguageNotice: null,
      questions: [
        {
          id: 'ai-q-1',
          questionText: '...',
          category: 'Resume-Based | Technical | Project-Related | Behavioural | Scenario-Based',
          difficulty: 'Easy | Medium | Hard | Expert',
          reasonForAsking: '...',
          relatedResumeItem: 'Exact skill or project from resume, or null',
          evaluationCriteria: ['criterion 1', 'criterion 2'],
        },
      ],
    }),
  ].join('\n')

  const userPrompt = JSON.stringify({
    role,
    experience,
    preferredInterviewType: interviewType,
    difficulty,
    requestedCount: questionCount,
    language,
    personality: profile.id,
    jobDescription: jobDescription ? jobDescription.slice(0, 2500) : null,
    resumeFacts: facts
      ? {
          technicalSkills: facts.technicalSkills,
          softSkills: facts.softSkills,
          projects: facts.projects,
          workExperience: facts.workExperience,
          education: facts.education,
        }
      : null,
  })

  const completion = await aiClient.generateCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.35,
  })

  const parsedJson = extractJsonObject(completion.rawText)
  const validated = generatedSetSchema.safeParse(parsedJson)

  if (!validated.success) {
    throw new ApiError(
      502,
      'AI provider returned an invalid personalized question set.',
      'AI_MALFORMED_RESPONSE',
      validated.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }))
    )
  }

  const questions = validated.data.questions
    .slice(0, questionCount)
    .map((q, idx) => ({
      id: `aiq_${crypto.randomUUID().slice(0, 8)}_${idx + 1}`,
      number: idx + 1,
      prompt: sanitize(q.questionText, 1000),
      questionText: sanitize(q.questionText, 1000),
      category: q.category,
      difficulty: q.difficulty,
      reasonForAsking: sanitize(q.reasonForAsking, 450),
      relatedResumeItem: q.relatedResumeItem
        ? sanitize(q.relatedResumeItem, 200)
        : null,
      evaluationCriteria: q.evaluationCriteria.map((c) => sanitize(c, 160)),
      hint: sanitize(q.reasonForAsking, 450),
      isDemo: false,
      isAiGenerated: true,
      language,
      personality: profile.id,
    }))

  return {
    isAiGenerated: true,
    isDemoContent: false,
    provider: completion.provider || aiClient.getStatus().provider,
    model: completion.model || aiClient.getStatus().model || null,
    role,
    language,
    languageSupported: validated.data.languageSupported,
    fallbackLanguageNotice: validated.data.fallbackLanguageNotice
      ? sanitize(validated.data.fallbackLanguageNotice, 300)
      : null,
    personality: profile.id,
    totalReturned: questions.length,
    questions,
    generatedAt: new Date().toISOString(),
  }
}
