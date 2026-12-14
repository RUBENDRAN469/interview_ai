import { z } from 'zod'
import { ApiError } from '../utils/ApiError.js'
import { aiService as defaultAiService } from './ai/aiService.js'
import { extractJsonObject } from './aiEvaluation.service.js'
import {
  getAnalyticsOverview,
  getAnalyticsPerformance,
  getPersonalizedImprovementPlan,
} from './analytics.service.js'

function sanitizeText(input, maxLength = 3500) {
  if (typeof input !== 'string') return ''
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, maxLength)
}

function sanitizeList(items, maxItems = 6, maxLength = 400) {
  if (!Array.isArray(items)) return []
  return items
    .map((item) => sanitizeText(item, maxLength))
    .filter(Boolean)
    .slice(0, maxItems)
}

function requireConfiguredAi(aiClient, featureLabel) {
  if (!aiClient.isConfigured()) {
    throw new ApiError(
      503,
      `${featureLabel} requires a configured AI provider on the server. InterviewIQ AI never substitutes unavailable AI with fake responses.`,
      'AI_NOT_CONFIGURED'
    )
  }
}

export const FRAMEWORK_DEFINITIONS = {
  star: {
    id: 'star',
    label: 'STAR Method (Behavioural)',
    sections: [
      { key: 'situation', title: 'Situation' },
      { key: 'task', title: 'Task' },
      { key: 'action', title: 'Action' },
      { key: 'result', title: 'Result' },
    ],
  },
  technical: {
    id: 'technical',
    label: 'Technical Explanation Structure',
    sections: [
      { key: 'definition', title: 'Definition' },
      { key: 'explanation', title: 'Explanation' },
      { key: 'example', title: 'Example' },
      { key: 'conclusion', title: 'Conclusion' },
    ],
  },
  coding: {
    id: 'coding',
    label: 'Coding Problem Walkthrough',
    sections: [
      { key: 'problem', title: 'Problem' },
      { key: 'approach', title: 'Approach' },
      { key: 'implementation', title: 'Implementation' },
      { key: 'complexity', title: 'Complexity' },
    ],
  },
  system_design: {
    id: 'system_design',
    label: 'System Design Blueprint',
    sections: [
      { key: 'requirements', title: 'Requirements' },
      { key: 'architecture', title: 'Architecture' },
      { key: 'tradeOffs', title: 'Trade-offs' },
      { key: 'scalability', title: 'Scalability' },
    ],
  },
}

export function resolveAnswerFramework(framework, questionCategory) {
  if (framework && framework !== 'auto' && FRAMEWORK_DEFINITIONS[framework]) {
    return FRAMEWORK_DEFINITIONS[framework]
  }

  switch (questionCategory) {
    case 'Behavioural':
    case 'HR':
      return FRAMEWORK_DEFINITIONS.star
    case 'Coding':
      return FRAMEWORK_DEFINITIONS.coding
    case 'System Design':
      return FRAMEWORK_DEFINITIONS.system_design
    default:
      return FRAMEWORK_DEFINITIONS.technical
  }
}

const chatAiSchema = z.object({
  replyMarkdown: z.string().trim().min(10).max(4000),
  keyTopics: z.array(z.string().trim().min(1)).max(8).optional().default([]),
  hintsWithoutSpoilers: z
    .array(z.string().trim().min(1))
    .max(5)
    .optional()
    .default([]),
  followUpPrompts: z
    .array(z.string().trim().min(1))
    .max(4)
    .optional()
    .default([]),
})

const explainAiSchema = z.object({
  topic: z.string().trim().min(1).max(150).optional(),
  simpleExplanation: z.string().trim().min(10).max(1200),
  detailedExplanation: z.string().trim().min(10).max(2500),
  realWorldExample: z.string().trim().min(10).max(1500),
  commonInterviewQuestions: z.array(z.string().trim().min(3)).min(1).max(6),
  importantConcepts: z.array(z.string().trim().min(2)).min(1).max(8),
  commonMistakes: z.array(z.string().trim().min(3)).min(1).max(6),
  followUpPracticeQuestions: z.array(z.string().trim().min(3)).min(1).max(5),
})

const answerPlanSectionSchema = z.object({
  key: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(80),
  guidance: z.string().trim().min(5).max(800),
  keyPointsToInclude: z.array(z.string().trim().min(2)).min(1).max(5),
  draftingPrompt: z.string().trim().min(5).max(400),
})

const answerPlanAiSchema = z.object({
  sections: z.array(answerPlanSectionSchema).min(4).max(4),
  pitfallsToAvoid: z.array(z.string().trim().min(3)).max(5).optional().default([]),
})

const recommendationsAiSchema = z.object({
  recommendedTopics: z.array(z.string().trim().min(2)).min(1).max(6),
  dailyPracticeTasks: z
    .array(
      z.object({
        id: z.string().trim().min(2).max(50).optional(),
        title: z.string().trim().min(4).max(220),
        estimatedMinutes: z.number().int().min(5).max(120).optional().default(15),
      })
    )
    .min(1)
    .max(5),
  weeklyLearningGoals: z.array(z.string().trim().min(4)).min(1).max(5),
  recommendedQuestionCategories: z.array(z.string().trim().min(2)).min(1).max(4),
  revisionSuggestions: z.array(z.string().trim().min(4)).min(1).max(5),
})

export async function generateCopilotChat(
  { mode = 'follow_up', message, questionContext = null, history = [] },
  { aiClient = defaultAiService } = {}
) {
  requireConfiguredAi(aiClient, 'AI Interview Copilot')

  const modeInstructions = {
    explain_question:
      'Break down what the interviewer is testing, key constraints, and why the question matters without giving a full memorized script.',
    hint:
      'Provide ONLY incremental hints and thinking cues. DO NOT reveal a complete final answer or full code solution.',
    explain_concept:
      'Explain the underlying technical concepts clearly with learning examples.',
    approach:
      'Outline a logical step-by-step answering framework and important topics to cover.',
    examples:
      'Provide illustrative educational examples for learning. Use generic technical scenarios clearly labeled as illustrative—never invent candidate achievements.',
    key_topics:
      'List the core technical or behavioral themes the candidate should address.',
    follow_up:
      'Answer the candidate’s practice question thoughtfully as a supportive interview coach.',
  }

  const systemPrompt = [
    'You are the InterviewIQ AI Practice Copilot — a study and preparation assistant.',
    'STRICT POLICY: You help candidates learn and structure their own answers during practice. Refuse to act as covert live cheating assistance, never fabricate candidate work experience/achievements, and never guarantee hiring outcomes.',
    `Active Mode: ${mode}. ${modeInstructions[mode] || modeInstructions.follow_up}`,
    'Respond with valid JSON ONLY (no HTML/scripts in strings, safe Markdown allowed inside replyMarkdown):',
    JSON.stringify({
      replyMarkdown: 'Helpful coaching response using clean Markdown.',
      keyTopics: ['Topic 1', 'Topic 2'],
      hintsWithoutSpoilers: ['Hint 1', 'Hint 2'],
      followUpPrompts: ['Suggested follow-up question 1', 'Suggested follow-up question 2'],
    }),
  ].join('\n')

  const sanitizedHistory = (history || []).slice(-6).map((turn) => ({
    role: turn.role,
    content: sanitizeText(turn.content, 800),
  }))

  const userPrompt = JSON.stringify({
    mode,
    userMessage: sanitizeText(message, 1500),
    questionContext: questionContext
      ? {
          questionPrompt: sanitizeText(questionContext.questionPrompt, 800),
          category: sanitizeText(questionContext.category, 60),
          difficulty: sanitizeText(questionContext.difficulty, 40),
          role: sanitizeText(questionContext.role, 100),
          experience: sanitizeText(questionContext.experience, 60),
          language: questionContext.language || 'English',
        }
      : null,
    recentConversation: sanitizedHistory,
  })

  const completion = await aiClient.generateCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.3,
  })

  const parsed = extractJsonObject(completion.rawText)
  const validated = chatAiSchema.safeParse(parsed)

  if (!validated.success) {
    throw new ApiError(
      502,
      'AI copilot returned an invalid structured chat response.',
      'AI_MALFORMED_RESPONSE'
    )
  }

  return {
    mode,
    practiceOnlyNotice:
      'Practice & Learning Assistant — designed for preparation and concept mastery.',
    provider: completion.provider || aiClient.getStatus().provider,
    replyMarkdown: sanitizeText(validated.data.replyMarkdown, 4000),
    keyTopics: sanitizeList(validated.data.keyTopics, 8, 120),
    hintsWithoutSpoilers: sanitizeList(
      validated.data.hintsWithoutSpoilers,
      5,
      300
    ),
    followUpPrompts: sanitizeList(validated.data.followUpPrompts, 4, 200),
    generatedAt: new Date().toISOString(),
  }
}

export async function explainTechnicalConcept(
  { topic, questionContext = '', role = 'Software Engineer', level = 'Intermediate' },
  { aiClient = defaultAiService } = {}
) {
  requireConfiguredAi(aiClient, 'Technical Concept Explainer')

  const cleanTopic = sanitizeText(topic, 120)
  const systemPrompt = [
    'You are a senior technical mentor for InterviewIQ AI.',
    'Explain the requested technical concept clearly for interview preparation. Never include HTML tags or scripts.',
    'Respond with valid JSON ONLY matching:',
    JSON.stringify({
      topic: cleanTopic,
      simpleExplanation: 'Plain-language intuitive summary.',
      detailedExplanation: 'Deeper mechanics, architecture, or runtime behavior.',
      realWorldExample: 'Practical production scenario illustrating the concept.',
      commonInterviewQuestions: ['Question 1', 'Question 2'],
      importantConcepts: ['Key concept 1', 'Key concept 2'],
      commonMistakes: ['Common misconception 1', 'Common misconception 2'],
      followUpPracticeQuestions: ['Follow-up drill 1', 'Follow-up drill 2'],
    }),
  ].join('\n')

  const userPrompt = JSON.stringify({
    topic: cleanTopic,
    targetRole: sanitizeText(role, 100),
    targetLevel: level,
    relatedInterviewQuestion: sanitizeText(questionContext, 800) || null,
  })

  const completion = await aiClient.generateCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.25,
  })

  const parsed = extractJsonObject(completion.rawText)
  const validated = explainAiSchema.safeParse(parsed)

  if (!validated.success) {
    throw new ApiError(
      502,
      'AI concept explainer returned an incomplete or malformed explanation.',
      'AI_MALFORMED_RESPONSE'
    )
  }

  const d = validated.data
  return {
    topic: sanitizeText(d.topic || cleanTopic, 120) || cleanTopic,
    level,
    provider: completion.provider || aiClient.getStatus().provider,
    simpleExplanation: sanitizeText(d.simpleExplanation, 1200),
    detailedExplanation: sanitizeText(d.detailedExplanation, 2500),
    realWorldExample: sanitizeText(d.realWorldExample, 1500),
    commonInterviewQuestions: sanitizeList(d.commonInterviewQuestions, 6, 300),
    importantConcepts: sanitizeList(d.importantConcepts, 8, 220),
    commonMistakes: sanitizeList(d.commonMistakes, 6, 300),
    followUpPracticeQuestions: sanitizeList(
      d.followUpPracticeQuestions,
      5,
      300
    ),
    generatedAt: new Date().toISOString(),
  }
}

export async function buildAnswerPlan(
  {
    questionPrompt,
    questionCategory = 'Technical',
    framework = 'auto',
    role = 'Software Engineer',
    experience = 'Fresher',
    candidateNotes = '',
  },
  { aiClient = defaultAiService } = {}
) {
  requireConfiguredAi(aiClient, 'AI Answer Structure Builder')

  const resolvedFramework = resolveAnswerFramework(framework, questionCategory)

  const systemPrompt = [
    'You are an interview answer architect for InterviewIQ AI.',
    `Generate a 4-section answer outline matching EXACTLY the framework "${resolvedFramework.label}" with section keys and titles:`,
    JSON.stringify(resolvedFramework.sections),
    'CRITICAL RULES:',
    '- Help the candidate organize their own thoughts.',
    '- NEVER invent candidate work experience, companies, metrics, or projects.',
    '- When personal examples are needed and candidateNotes is empty, prompt the candidate with placeholders like "[Describe a real project or bug you resolved]".',
    'Respond with valid JSON ONLY matching:',
    JSON.stringify({
      sections: resolvedFramework.sections.map((s) => ({
        key: s.key,
        title: s.title,
        guidance: 'How to approach this section effectively.',
        keyPointsToInclude: ['Point 1', 'Point 2'],
        draftingPrompt: 'Specific question to help the candidate write this section.',
      })),
      pitfallsToAvoid: ['Pitfall 1', 'Pitfall 2'],
    }),
  ].join('\n')

  const userPrompt = JSON.stringify({
    questionPrompt: sanitizeText(questionPrompt, 1000),
    questionCategory,
    frameworkId: resolvedFramework.id,
    role: sanitizeText(role, 100),
    experience: sanitizeText(experience, 60),
    candidateNotes: sanitizeText(candidateNotes, 1200) || null,
  })

  const completion = await aiClient.generateCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.25,
  })

  const parsed = extractJsonObject(completion.rawText)
  const validated = answerPlanAiSchema.safeParse(parsed)

  if (!validated.success) {
    throw new ApiError(
      502,
      'AI answer structure builder returned an invalid plan format.',
      'AI_MALFORMED_RESPONSE'
    )
  }

  return {
    framework: resolvedFramework.id,
    frameworkLabel: resolvedFramework.label,
    questionCategory,
    provider: completion.provider || aiClient.getStatus().provider,
    sections: validated.data.sections.map((section, idx) => ({
      key: resolvedFramework.sections[idx]?.key || sanitizeText(section.key, 40),
      title:
        resolvedFramework.sections[idx]?.title || sanitizeText(section.title, 80),
      guidance: sanitizeText(section.guidance, 800),
      keyPointsToInclude: sanitizeList(section.keyPointsToInclude, 5, 220),
      draftingPrompt: sanitizeText(section.draftingPrompt, 400),
    })),
    pitfallsToAvoid: sanitizeList(validated.data.pitfallsToAvoid, 5, 250),
    integrityNote:
      'Use this outline to structure your own genuine experience and technical understanding.',
    generatedAt: new Date().toISOString(),
  }
}

export async function getPersonalizedRecommendations(
  filters = {},
  { aiClient = defaultAiService } = {}
) {
  const [overview, performance, improvementPlan] = await Promise.all([
    Promise.resolve(getAnalyticsOverview(filters)),
    Promise.resolve(getAnalyticsPerformance(filters)),
    getPersonalizedImprovementPlan(filters, { aiClient }),
  ])

  const evaluatedCount = performance.evaluatedCount || 0

  const verifiedPerformance = {
    hasEvaluationData: evaluatedCount > 0,
    evaluatedCount,
    totalInterviews: overview.totalInterviews || 0,
    averageInterviewScore: overview.averageInterviewScore,
    bestInterviewScore: overview.bestInterviewScore,
    strongestCategory: performance.strongestCategory,
    weakestCategory: performance.weakestCategory,
    categoryAverages: performance.categoryAverages || [],
  }

  if (evaluatedCount === 0) {
    return {
      hasEvaluationData: false,
      aiConfigured: aiClient.isConfigured(),
      recommendationSource: 'none',
      aiGenerated: false,
      verifiedPerformance,
      learningPlan: {
        recommendedTopics: [],
        dailyPracticeTasks: [],
        weeklyLearningGoals: [],
        recommendedQuestionCategories: [],
        revisionSuggestions: [],
      },
      practiceProgress: {
        completedActivities: 0,
        totalActivities: 0,
        completionPercent: 0,
        activities: [],
      },
      advisoryDisclaimer:
        'Complete and evaluate at least one practice answer to generate personalized recommendations from verified performance scores.',
    }
  }

  const ruleBasedPlan = {
    recommendedTopics: improvementPlan.recommendedTopics || [],
    dailyPracticeTasks: (improvementPlan.practiceActivities || []).map((a) => ({
      id: a.id,
      title: a.title,
      estimatedMinutes: 15,
      completed: Boolean(a.completed),
    })),
    weeklyLearningGoals: improvementPlan.weeklyGoals || [],
    recommendedQuestionCategories: improvementPlan.recommendedNextInterviewType
      ? [
          improvementPlan.recommendedNextInterviewType.interviewType,
          performance.weakestCategory?.label || 'Technical',
        ]
      : ['Technical'],
    revisionSuggestions: (improvementPlan.topPriorities || []).map(
      (p) => `Focus on ${p.label} (avg ${p.averageScore}%): ${p.topic}`
    ),
  }

  if (!aiClient.isConfigured()) {
    return {
      hasEvaluationData: true,
      aiConfigured: false,
      recommendationSource: 'rule-based',
      aiGenerated: false,
      verifiedPerformance,
      learningPlan: ruleBasedPlan,
      practiceProgress: {
        ...(improvementPlan.progressSummary || {
          completedActivities: 0,
          totalActivities: 0,
          completionPercent: 0,
        }),
        activities: improvementPlan.practiceActivities || [],
      },
      advisoryDisclaimer:
        'Shown recommendations are rule-based study suggestions derived strictly from your saved evaluation scores. Configure a server AI provider for AI-tailored study guidance. Recommendations do not guarantee hiring outcomes.',
    }
  }

  try {
    const completion = await aiClient.generateCompletion({
      systemPrompt: [
        'You are the Personalized Learning Assistant for InterviewIQ AI.',
        'Generate structured study recommendations grounded strictly in the provided verified evaluation performance data.',
        'NEVER invent test scores, past achievements, or promise hiring outcomes.',
        'Respond with valid JSON ONLY matching:',
        JSON.stringify({
          recommendedTopics: ['Topic 1', 'Topic 2'],
          dailyPracticeTasks: [
            { id: 'task_1', title: 'Actionable 15-min drill', estimatedMinutes: 15 },
          ],
          weeklyLearningGoals: ['Goal 1', 'Goal 2'],
          recommendedQuestionCategories: ['Technical', 'System Design'],
          revisionSuggestions: ['Revision focus 1', 'Revision focus 2'],
        }),
      ].join('\n'),
      userPrompt: JSON.stringify({
        verifiedPerformance,
        recurringWeakAreas: improvementPlan.topPriorities || [],
      }),
      temperature: 0.25,
    })

    const parsed = extractJsonObject(completion.rawText)
    const validated = recommendationsAiSchema.safeParse(parsed)
    if (!validated.success) {
      throw new ApiError(502, 'Malformed AI learning plan', 'AI_MALFORMED_RESPONSE')
    }

    const aiData = validated.data
    const completedSet = new Set(
      (improvementPlan.practiceActivities || [])
        .filter((a) => a.completed)
        .map((a) => a.id)
    )

    return {
      hasEvaluationData: true,
      aiConfigured: true,
      recommendationSource: 'ai-assisted',
      aiGenerated: true,
      provider: completion.provider || aiClient.getStatus().provider,
      verifiedPerformance,
      learningPlan: {
        recommendedTopics: sanitizeList(aiData.recommendedTopics, 6, 180),
        dailyPracticeTasks: aiData.dailyPracticeTasks.map((t, idx) => ({
          id: sanitizeText(t.id || `copilot_task_${idx + 1}`, 50),
          title: sanitizeText(t.title, 220),
          estimatedMinutes: t.estimatedMinutes || 15,
          completed: completedSet.has(t.id),
        })),
        weeklyLearningGoals: sanitizeList(aiData.weeklyLearningGoals, 5, 220),
        recommendedQuestionCategories: sanitizeList(
          aiData.recommendedQuestionCategories,
          4,
          60
        ),
        revisionSuggestions: sanitizeList(aiData.revisionSuggestions, 5, 250),
      },
      practiceProgress: {
        ...(improvementPlan.progressSummary || {
          completedActivities: 0,
          totalActivities: 0,
          completionPercent: 0,
        }),
        activities: improvementPlan.practiceActivities || [],
      },
      advisoryDisclaimer:
        'Verified scores reflect your actual evaluated answers; study recommendations are AI-assisted coaching guidance and do not guarantee hiring outcomes.',
    }
  } catch {
    return {
      hasEvaluationData: true,
      aiConfigured: true,
      recommendationSource: 'rule-based-fallback',
      aiGenerated: false,
      verifiedPerformance,
      learningPlan: ruleBasedPlan,
      practiceProgress: {
        ...(improvementPlan.progressSummary || {
          completedActivities: 0,
          totalActivities: 0,
          completionPercent: 0,
        }),
        activities: improvementPlan.practiceActivities || [],
      },
      advisoryDisclaimer:
        'AI provider temporarily failed to return structured recommendations; showing rule-based suggestions derived directly from your verified evaluation scores.',
    }
  }
}
