import { ApiError } from '../utils/ApiError.js'
import { aiService as defaultAiService } from './ai/aiService.js'
import { extractJsonObject } from './aiEvaluation.service.js'
import {
  getAllSessionRecords,
  getCompletedActivityIds,
  getSessionRecordById,
} from './interviewSession.service.js'

const CRITERIA_META = [
  { key: 'relevance', label: 'Relevance', weight: 0.25 },
  { key: 'clarity', label: 'Clarity', weight: 0.2 },
  { key: 'depth', label: 'Depth', weight: 0.2 },
  { key: 'structure', label: 'Structure', weight: 0.15 },
  { key: 'technicalAccuracy', label: 'Technical Accuracy', weight: 0.2 },
]

const CRITERION_GUIDANCE = {
  relevance: {
    topic: 'Direct Question Alignment & Scope Control',
    activityTitle: 'Practice 2-minute thesis-first answers before adding background details',
    nextTrack: 'Technical',
  },
  clarity: {
    topic: 'Concise Explanations & Plain-Language Framing',
    activityTitle: 'Record 3 short explanations and trim filler/ambiguous phrasing',
    nextTrack: 'HR',
  },
  depth: {
    topic: 'Concrete Examples, Trade-Offs & Production Edge Cases',
    activityTitle: 'Add one concrete real-world metric or trade-off to each practice answer',
    nextTrack: 'System Design',
  },
  structure: {
    topic: 'Logical Sequencing (Problem -> Approach -> Outcome)',
    activityTitle: 'Outline answers with numbered steps or STAR checkpoints before speaking',
    nextTrack: 'Behavioural',
  },
  technicalAccuracy: {
    topic: 'Core Technical Precision & Terminology Verification',
    activityTitle: 'Review fundamentals and verify key system/API claims against docs',
    nextTrack: 'Coding',
  },
}

const RANGE_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
}

function round1(value) {
  return Math.round(value * 10) / 10
}

function getRangeCutoff(range) {
  const days = RANGE_DAYS[range]
  if (!days) return null
  return Date.now() - days * 24 * 60 * 60 * 1000
}

function filterSessions({ range = 'all', category = 'all', difficulty = 'all' } = {}) {
  const cutoff = getRangeCutoff(range)

  return getAllSessionRecords()
    .filter((session) => {
      if (session.answersByQuestionId.size === 0) return false

      if (cutoff !== null) {
        const ts = Date.parse(session.updatedAt || session.createdAt)
        if (!Number.isNaN(ts) && ts < cutoff) return false
      }

      if (category !== 'all' && session.metadata.interviewType !== category) {
        return false
      }

      if (difficulty !== 'all' && session.metadata.difficulty !== difficulty) {
        return false
      }

      return true
    })
    .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
}

function computeCriteriaStats(evaluations) {
  if (evaluations.length === 0) {
    return {
      categoryAverages: CRITERIA_META.map((c) => ({
        criterion: c.key,
        label: c.label,
        weightPercent: Math.round(c.weight * 100),
        averageScore: null,
        evaluationCount: 0,
      })),
      strongestCategory: null,
      weakestCategory: null,
    }
  }

  const categoryAverages = CRITERIA_META.map((c) => {
    const sum = evaluations.reduce(
      (acc, ev) => acc + (ev.criteriaScores?.[c.key] ?? 0),
      0
    )
    return {
      criterion: c.key,
      label: c.label,
      weightPercent: Math.round(c.weight * 100),
      averageScore: round1(sum / evaluations.length),
      evaluationCount: evaluations.length,
    }
  })

  const sorted = [...categoryAverages].sort(
    (a, b) => b.averageScore - a.averageScore
  )

  return {
    categoryAverages,
    strongestCategory: sorted[0] || null,
    weakestCategory: sorted[sorted.length - 1] || null,
  }
}

function computeSessionMetrics(session) {
  const answers = Array.from(session.answersByQuestionId.values()).sort(
    (a, b) => a.questionNumber - b.questionNumber
  )
  const evaluations = Array.from(session.evaluationsById.values()).sort(
    (a, b) => a.questionNumber - b.questionNumber
  )

  const recordingSeconds = answers.reduce(
    (sum, a) => sum + (a.recordingDurationSeconds || 0),
    0
  )

  const averageScore =
    evaluations.length > 0
      ? round1(
          evaluations.reduce((sum, e) => sum + e.overallScore, 0) /
            evaluations.length
        )
      : null

  const totalQuestions = Math.max(session.totalQuestions || 5, answers.length)
  const questionsSkipped = Math.max(0, totalQuestions - answers.length)

  let completionStatus = 'incomplete'
  if (evaluations.length > 0 && answers.length >= totalQuestions && evaluations.length >= answers.length) {
    completionStatus = 'complete'
  } else if (evaluations.length > 0) {
    completionStatus = 'partially_evaluated'
  }

  return {
    answers,
    evaluations,
    recordingSeconds,
    averageScore,
    totalQuestions,
    questionsAnswered: answers.length,
    questionsSkipped,
    completionStatus,
  }
}

export function getAnalyticsOverview(filters = {}) {
  const sessions = filterSessions(filters)
  const sessionStats = sessions.map((s) => ({
    session: s,
    ...computeSessionMetrics(s),
  }))

  const evaluatedSessions = sessionStats.filter((s) => s.averageScore !== null)
  const totalInterviews = sessionStats.length
  const totalAnswersSubmitted = sessionStats.reduce(
    (sum, s) => sum + s.questionsAnswered,
    0
  )
  const totalEvaluationsCompleted = sessionStats.reduce(
    (sum, s) => sum + s.evaluations.length,
    0
  )
  const totalRecordingSeconds = sessionStats.reduce(
    (sum, s) => sum + s.recordingSeconds,
    0
  )

  const averageInterviewScore =
    evaluatedSessions.length > 0
      ? round1(
          evaluatedSessions.reduce((sum, s) => sum + s.averageScore, 0) /
            evaluatedSessions.length
        )
      : null

  const bestInterviewScore =
    evaluatedSessions.length > 0
      ? round1(Math.max(...evaluatedSessions.map((s) => s.averageScore)))
      : null

  let improvementTrend = null
  if (evaluatedSessions.length >= 2) {
    const first = evaluatedSessions[0].averageScore
    const latest = evaluatedSessions[evaluatedSessions.length - 1].averageScore
    const delta = round1(latest - first)
    improvementTrend = {
      delta,
      formatted: delta >= 0 ? `+${delta}` : `${delta}`,
      direction: delta > 0.5 ? 'up' : delta < -0.5 ? 'down' : 'flat',
    }
  }

  const recentActivity = [...sessionStats]
    .reverse()
    .slice(0, 8)
    .map((item) => ({
      interviewId: item.session.interviewId,
      role: item.session.metadata.role,
      interviewType: item.session.metadata.interviewType,
      difficulty: item.session.metadata.difficulty,
      totalQuestions: item.totalQuestions,
      questionsAnswered: item.questionsAnswered,
      evaluatedCount: item.evaluations.length,
      averageScore: item.averageScore,
      completionStatus: item.completionStatus,
      updatedAt: item.session.updatedAt,
    }))

  return {
    filters,
    hasData: totalInterviews > 0,
    hasEvaluations: evaluatedSessions.length > 0,
    totalInterviews,
    evaluatedInterviews: evaluatedSessions.length,
    totalAnswersSubmitted,
    totalEvaluationsCompleted,
    averageInterviewScore,
    bestInterviewScore,
    totalPracticeSeconds: totalRecordingSeconds,
    totalPracticeMinutes: Math.round(totalRecordingSeconds / 60),
    improvementTrend,
    recentActivity,
  }
}

export function getAnalyticsPerformance(filters = {}) {
  const sessions = filterSessions(filters)
  const sessionStats = sessions.map((s) => ({
    session: s,
    ...computeSessionMetrics(s),
  }))

  const allEvaluations = sessionStats.flatMap((s) => s.evaluations)
  const { categoryAverages, strongestCategory, weakestCategory } =
    computeCriteriaStats(allEvaluations)

  const radarData = categoryAverages.map((c) => ({
    subject: c.label,
    score: c.averageScore ?? 0,
    fullMark: 100,
  }))

  const evaluatedSessions = sessionStats.filter((s) => s.averageScore !== null)
  const progressionSeries = evaluatedSessions.map((item, idx) => ({
    interviewId: item.session.interviewId,
    label: `#${idx + 1} ${item.session.metadata.interviewType}`,
    date: item.session.updatedAt,
    role: item.session.metadata.role,
    category: item.session.metadata.interviewType,
    difficulty: item.session.metadata.difficulty,
    averageScore: item.averageScore,
    evaluatedCount: item.evaluations.length,
  }))

  // Breakdown grouped by interview category (Technical, Behavioural, etc.)
  const byCategoryMap = new Map()
  for (const item of evaluatedSessions) {
    const cat = item.session.metadata.interviewType
    const existing = byCategoryMap.get(cat) || { scores: [], interviews: 0 }
    existing.scores.push(item.averageScore)
    existing.interviews += 1
    byCategoryMap.set(cat, existing)
  }

  const interviewCategoryBreakdown = Array.from(byCategoryMap.entries()).map(
    ([category, info]) => ({
      category,
      averageScore: round1(
        info.scores.reduce((acc, s) => acc + s, 0) / info.scores.length
      ),
      interviewCount: info.interviews,
    })
  )

  let trendSummary = {
    status: 'insufficient_data',
    delta: null,
    message: 'Complete at least 2 evaluated interviews to measure score trends.',
  }

  if (progressionSeries.length >= 2) {
    const delta = round1(
      progressionSeries[progressionSeries.length - 1].averageScore -
        progressionSeries[0].averageScore
    )
    trendSummary = {
      status: delta > 0.5 ? 'improving' : delta < -0.5 ? 'declining' : 'stable',
      delta,
      message:
        delta > 0.5
          ? `Scores improved by +${delta} points across your evaluated sessions.`
          : delta < -0.5
            ? `Scores declined by ${delta} points across recent evaluated sessions.`
            : 'Scores remained steady across evaluated sessions.',
    }
  }

  return {
    filters,
    hasData: allEvaluations.length > 0,
    evaluatedCount: allEvaluations.length,
    categoryAverages,
    strongestCategory,
    weakestCategory,
    radarData,
    progressionSeries,
    interviewCategoryBreakdown,
    trendSummary,
  }
}

export async function getPersonalizedImprovementPlan(
  filters = {},
  { aiClient = defaultAiService, interviewId = null } = {}
) {
  let sessions = filterSessions(filters)
  if (interviewId) {
    const single = getSessionRecordById(interviewId)
    sessions = single ? [single] : []
  }

  const evaluations = sessions.flatMap((s) =>
    Array.from(s.evaluationsById.values())
  )

  if (evaluations.length === 0) {
    return {
      hasData: false,
      source: 'none',
      aiGenerated: false,
      message:
        'Evaluate at least one submitted answer to generate a personalized improvement plan from real scores.',
      topPriorities: [],
      recommendedTopics: [],
      practiceActivities: [],
      weeklyGoals: [],
      recommendedNextInterviewType: null,
      progressSummary: {
        completedActivities: 0,
        totalActivities: 0,
        completionPercent: 0,
      },
    }
  }

  const { categoryAverages, weakestCategory } = computeCriteriaStats(evaluations)
  const ascending = [...categoryAverages].sort(
    (a, b) => a.averageScore - b.averageScore
  )
  const bottomThree = ascending.slice(0, 3)

  const recurringMissing = []
  const recurringImprovements = []
  for (const ev of evaluations) {
    for (const pt of ev.missingKeyPoints || []) {
      if (!recurringMissing.includes(pt)) recurringMissing.push(pt)
    }
    for (const imp of ev.improvementAreas || []) {
      if (!recurringImprovements.includes(imp)) recurringImprovements.push(imp)
    }
  }

  const completedSet = getCompletedActivityIds()

  const buildRuleBasedPlan = () => {
    const topPriorities = bottomThree.map((dim, idx) => ({
      rank: idx + 1,
      criterion: dim.label,
      currentAverage: dim.averageScore,
      reason: `${dim.label} scored ${dim.averageScore}/100 across ${dim.evaluationCount} evaluated answer${dim.evaluationCount === 1 ? '' : 's'}.`,
    }))

    const recommendedTopics = [
      ...bottomThree.map((dim) => CRITERION_GUIDANCE[dim.criterion]?.topic),
      ...recurringMissing.slice(0, 3),
    ]
      .filter(Boolean)
      .slice(0, 5)

    const practiceActivities = bottomThree.map((dim) => {
      const id = `act_${dim.criterion}`
      return {
        id,
        title:
          CRITERION_GUIDANCE[dim.criterion]?.activityTitle ||
          `Practice strengthening ${dim.label}`,
        targetCriterion: dim.label,
        estimatedMinutes: 15,
        completed: completedSet.has(id),
      }
    })

    if (recurringImprovements[0]) {
      practiceActivities.push({
        id: 'act_feedback_drill',
        title: `Drill: ${recurringImprovements[0]}`,
        targetCriterion: weakestCategory?.label || 'Overall',
        estimatedMinutes: 20,
        completed: completedSet.has('act_feedback_drill'),
      })
    }

    const weakestKey = weakestCategory?.criterion || 'depth'
    const nextTrack =
      CRITERION_GUIDANCE[weakestKey]?.nextTrack || 'Technical'

    const avgOverall = round1(
      evaluations.reduce((sum, e) => sum + e.overallScore, 0) /
        evaluations.length
    )

    const weeklyGoals = [
      `Raise ${bottomThree[0].label} from ${bottomThree[0].averageScore}/100 toward ${Math.min(95, Math.round(bottomThree[0].averageScore + 10))}/100.`,
      `Complete ${practiceActivities.length} targeted practice drills (${practiceActivities.reduce((s, a) => s + a.estimatedMinutes, 0)} min total).`,
      `Run 1 focused ${nextTrack} session and aim above your current ${avgOverall}/100 baseline.`,
    ]

    const completedActivities = practiceActivities.filter(
      (a) => a.completed
    ).length

    return {
      hasData: true,
      source: 'rule_based',
      aiGenerated: false,
      label: 'Rule-Based Plan (Derived from Real Scores)',
      topPriorities,
      recommendedTopics,
      practiceActivities,
      weeklyGoals,
      recommendedNextInterviewType: {
        interviewType: nextTrack,
        reason: `Recommended because ${bottomThree[0].label} (${bottomThree[0].averageScore}/100) is currently your lowest scoring dimension.`,
      },
      progressSummary: {
        completedActivities,
        totalActivities: practiceActivities.length,
        completionPercent:
          practiceActivities.length > 0
            ? Math.round((completedActivities / practiceActivities.length) * 100)
            : 0,
      },
    }
  }

  const rulePlan = buildRuleBasedPlan()

  // Enhance with AI recommendations ONLY when AI provider is configured
  if (!aiClient.isConfigured()) {
    return rulePlan
  }

  try {
    const completion = await aiClient.generateCompletion({
      systemPrompt:
        'Generate a concise JSON interview improvement plan strictly from these real dimension scores. Do NOT invent achievements. Return JSON: { "recommendedTopics": string[], "weeklyGoals": string[] }',
      userPrompt: JSON.stringify({
        categoryAverages,
        recurringImprovements: recurringImprovements.slice(0, 4),
        recurringMissing: recurringMissing.slice(0, 4),
      }),
      temperature: 0.2,
    })

    const parsed = extractJsonObject(completion.rawText)
    const topics = Array.isArray(parsed?.recommendedTopics)
      ? parsed.recommendedTopics.filter((t) => typeof t === 'string').slice(0, 5)
      : rulePlan.recommendedTopics
    const goals = Array.isArray(parsed?.weeklyGoals)
      ? parsed.weeklyGoals.filter((g) => typeof g === 'string').slice(0, 3)
      : rulePlan.weeklyGoals

    return {
      ...rulePlan,
      source: 'ai_assisted',
      aiGenerated: true,
      label: `AI-Assisted Plan (${aiClient.getStatus().provider})`,
      recommendedTopics: topics.length > 0 ? topics : rulePlan.recommendedTopics,
      weeklyGoals: goals.length > 0 ? goals : rulePlan.weeklyGoals,
    }
  } catch {
    // Fall back transparently to rule-based plan derived from real scores
    return rulePlan
  }
}

export async function getInterviewFinalReport(
  interviewId,
  { aiClient = defaultAiService } = {}
) {
  const session = getSessionRecordById(interviewId)
  if (!session) {
    throw new ApiError(
      404,
      `Interview session '${interviewId}' was not found.`,
      'INTERVIEW_NOT_FOUND'
    )
  }

  const stats = computeSessionMetrics(session)
  const { categoryAverages, strongestCategory, weakestCategory } =
    computeCriteriaStats(stats.evaluations)

  const evalByQuestionId = new Map(
    stats.evaluations.map((e) => [e.questionId, e])
  )

  const questionReports = stats.answers.map((answer) => {
    const evaluation = evalByQuestionId.get(answer.questionId) || null
    return {
      answerId: answer.answerId,
      questionId: answer.questionId,
      questionNumber: answer.questionNumber,
      questionPrompt: answer.questionPrompt,
      category: answer.category || session.metadata.interviewType,
      inputMethod: answer.inputMethod,
      wordCount: answer.wordCount,
      recordingDurationSeconds: answer.recordingDurationSeconds,
      submittedAt: answer.submittedAt,
      evaluationStatus: evaluation ? 'completed' : 'pending',
      evaluation,
    }
  })

  const improvementPlan = await getPersonalizedImprovementPlan(
    {},
    { aiClient, interviewId }
  )

  return {
    interviewId: session.interviewId,
    temporarySession: true,
    authenticated: false,
    shareableLinkEnabled: false,
    shareNote:
      'Public share links are disabled because temporary sessions do not have account-level access control.',
    metadata: session.metadata,
    interviewDate: session.createdAt,
    updatedAt: session.updatedAt,
    durationMinutes: session.metadata.durationMinutes || 20,
    actualRecordingSeconds: stats.recordingSeconds,
    totalQuestions: stats.totalQuestions,
    questionsAnswered: stats.questionsAnswered,
    questionsSkipped: stats.questionsSkipped,
    evaluatedCount: stats.evaluations.length,
    pendingCount: Math.max(0, stats.questionsAnswered - stats.evaluations.length),
    completionStatus: stats.completionStatus,
    isIncompleteReport: stats.evaluations.length === 0,
    overallInterviewScore: stats.averageScore,
    averageAnswerScore: stats.averageScore,
    strongestCategory,
    weakestCategory,
    categoryAverages,
    questionReports,
    improvementPlan,
  }
}
