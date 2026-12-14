import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { InterviewRecord } from '../models/InterviewRecord.js'
import { ApiError } from '../utils/ApiError.js'

const sessionStore = new Map()
const inFlightEvaluations = new Set()
const inFlightAnswerSaves = new Set()
const completedActivityIds = new Set()

function syncSessionToDatabase(session) {
  if (mongoose.connection.readyState !== 1) return Promise.resolve(false)

  const answers = Array.from(session.answersByQuestionId.values())
  const evaluations = Array.from(session.evaluationsById.values())

  return InterviewRecord.findOneAndUpdate(
    { interviewId: session.interviewId },
    {
      $set: {
        interviewId: session.interviewId,
        sessionToken: session.sessionToken || null,
        metadata: session.metadata,
        totalQuestions: session.totalQuestions,
        answers,
        evaluations,
      },
    },
    { upsert: true, new: true }
  )
    .then(() => true)
    .catch((err) => {
      console.error(
        `[Database] Failed to sync interview '${session.interviewId}': ${err.message}`
      )
      return false
    })
}

export async function hydrateSessionsFromDatabase() {
  if (mongoose.connection.readyState !== 1) return 0
  try {
    const records = await InterviewRecord.find({}).lean()
    let loaded = 0
    for (const doc of records) {
      if (!doc?.interviewId || sessionStore.has(doc.interviewId)) continue
      const answersMap = new Map()
      for (const ans of doc.answers || []) {
        if (ans?.questionId) {
          answersMap.set(ans.questionId, ans)
        }
      }
      const evalsMap = new Map()
      for (const ev of doc.evaluations || []) {
        if (ev?.evaluationId) {
          evalsMap.set(ev.evaluationId, ev)
        }
      }
      sessionStore.set(doc.interviewId, {
        interviewId: doc.interviewId,
        sessionToken: doc.sessionToken || null,
        temporarySession: true,
        authenticated: false,
        metadata: doc.metadata || {},
        totalQuestions: doc.totalQuestions || 5,
        answersByQuestionId: answersMap,
        evaluationsById: evalsMap,
        createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
      })
      loaded += 1
    }
    return loaded
  } catch (err) {
    console.error(`[Database] Failed to hydrate interview records: ${err.message}`)
    return 0
  }
}

function countWords(text) {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

function getOrCreateSession(interviewId, hints = {}) {
  let session = sessionStore.get(interviewId)
  if (!session) {
    session = {
      interviewId,
      sessionToken: hints.sessionToken || null,
      temporarySession: true,
      authenticated: false,
      metadata: {
        role: hints.role || 'Software Engineer',
        experience: hints.experience || 'Intermediate',
        interviewType: hints.interviewType || 'Technical',
        difficulty: hints.difficulty || 'Medium',
        durationMinutes: hints.durationMinutes || 20,
        language: hints.language || 'English',
        personality: hints.personality || 'Professional Recruiter',
      },
      totalQuestions: hints.totalQuestions || 5,
      answersByQuestionId: new Map(),
      evaluationsById: new Map(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    sessionStore.set(interviewId, session)
  } else {
    if (hints.totalQuestions && hints.totalQuestions > 0) {
      session.totalQuestions = hints.totalQuestions
    }
    if (hints.role) session.metadata.role = hints.role
    if (hints.experience) session.metadata.experience = hints.experience
    if (hints.interviewType) session.metadata.interviewType = hints.interviewType
    if (hints.difficulty) session.metadata.difficulty = hints.difficulty
    if (hints.durationMinutes) session.metadata.durationMinutes = hints.durationMinutes
    if (hints.language) session.metadata.language = hints.language
    if (hints.personality) session.metadata.personality = hints.personality
  }
  return session
}

export function registerConfiguredSession(configurationId, normalizedConfig) {
  const sessionToken = `tok_${crypto.randomUUID()}`
  const session = getOrCreateSession(configurationId, {
    sessionToken,
    role: normalizedConfig.role,
    experience: normalizedConfig.experience,
    interviewType: normalizedConfig.interviewType,
    difficulty: normalizedConfig.difficulty,
    durationMinutes: normalizedConfig.duration,
    language: normalizedConfig.language,
    personality: normalizedConfig.personality,
    totalQuestions: normalizedConfig.questionCount,
  })
  void syncSessionToDatabase(session)
  return session
}

export function assertSessionOwnership(interviewId, providedToken) {
  if (!providedToken) return
  const session = sessionStore.get(interviewId)
  if (!session || !session.sessionToken) return

  const expectedBuf = Buffer.from(session.sessionToken)
  const actualBuf = Buffer.from(String(providedToken))
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    throw new ApiError(
      403,
      'Access denied: invalid session token for this interview.',
      'SESSION_ACCESS_DENIED'
    )
  }
}

function formatProgressSnapshot(session, overrideTotalQuestions) {
  const totalQuestions = Math.max(
    overrideTotalQuestions || session.totalQuestions || 5,
    session.answersByQuestionId.size
  )
  const answers = Array.from(session.answersByQuestionId.values()).sort(
    (a, b) => a.questionNumber - b.questionNumber
  )
  const completedCount = answers.length
  const remainingCount = Math.max(0, totalQuestions - completedCount)
  const progressPercent =
    totalQuestions > 0
      ? Math.min(100, Math.round((completedCount / totalQuestions) * 100))
      : 0

  return {
    interviewId: session.interviewId,
    temporarySession: true,
    authenticated: false,
    metadata: session.metadata,
    totalQuestions,
    completedCount,
    remainingCount,
    progressPercent,
    isComplete: completedCount >= totalQuestions,
    completedQuestionIds: answers.map((a) => a.questionId),
    answers,
    updatedAt: session.updatedAt,
  }
}

export function saveInterviewAnswer(interviewId, payload) {
  const session = getOrCreateSession(interviewId, {
    totalQuestions: payload.totalQuestions,
    role: payload.role,
    experience: payload.experience,
    interviewType: payload.category,
    difficulty: payload.difficulty,
  })
  const cleanText = payload.answerText.trim()
  const now = new Date().toISOString()

  const existing = session.answersByQuestionId.get(payload.questionId)
  const answerChanged = !existing || existing.answerText !== cleanText

  const answerRecord = {
    answerId: existing?.answerId || `ans_${crypto.randomUUID()}`,
    questionId: payload.questionId,
    questionNumber: payload.questionNumber,
    questionPrompt: payload.questionPrompt,
    category: payload.category || session.metadata.interviewType,
    answerText: cleanText,
    wordCount: countWords(cleanText),
    characterCount: cleanText.length,
    inputMethod: payload.inputMethod,
    recordingDurationSeconds: Math.round(payload.recordingDurationSeconds || 0),
    audioStored: false,
    aiScored: answerChanged ? false : Boolean(existing?.aiScored),
    evaluationStatus: answerChanged
      ? 'pending'
      : existing?.evaluationStatus || 'pending',
    evaluationId: answerChanged ? null : existing?.evaluationId || null,
    overallScore: answerChanged ? null : existing?.overallScore ?? null,
    submittedAt: now,
  }

  const isUpdate = Boolean(existing)
  session.answersByQuestionId.set(payload.questionId, answerRecord)
  session.updatedAt = now
  void syncSessionToDatabase(session)

  return {
    isUpdate,
    answer: answerRecord,
    progress: formatProgressSnapshot(session, payload.totalQuestions),
  }
}

export function acquireAnswerSubmissionLock(interviewId, questionId) {
  const key = `${interviewId}:${questionId}`
  if (inFlightAnswerSaves.has(key)) {
    throw new ApiError(
      409,
      'An answer submission for this question is already in progress.',
      'ANSWER_SUBMISSION_IN_PROGRESS'
    )
  }
  inFlightAnswerSaves.add(key)
  return () => inFlightAnswerSaves.delete(key)
}

export function getInterviewProgress(interviewId, totalQuestionsHint) {
  const existing = sessionStore.get(interviewId)
  if (!existing) {
    const totalQuestions = totalQuestionsHint || 5
    return {
      interviewId,
      temporarySession: true,
      authenticated: false,
      totalQuestions,
      completedCount: 0,
      remainingCount: totalQuestions,
      progressPercent: 0,
      isComplete: false,
      completedQuestionIds: [],
      answers: [],
      updatedAt: null,
    }
  }

  return formatProgressSnapshot(existing, totalQuestionsHint)
}

export function findSessionAnswer(interviewId, answerIdOrQuestionId) {
  const session = sessionStore.get(interviewId)
  if (!session) return { session: null, answer: null }

  for (const answer of session.answersByQuestionId.values()) {
    if (
      answer.answerId === answerIdOrQuestionId ||
      answer.questionId === answerIdOrQuestionId
    ) {
      return { session, answer }
    }
  }

  return { session, answer: null }
}

export function getExistingEvaluationForAnswer(interviewId, answer) {
  const session = sessionStore.get(interviewId)
  if (!session || !answer?.evaluationId) return null
  const existing = session.evaluationsById.get(answer.evaluationId)
  if (!existing) return null
  if (existing.evaluatedAnswerSnapshot !== answer.answerText) return null
  return existing
}

export function acquireEvaluationLock(interviewId, answerId) {
  const key = `${interviewId}:${answerId}`
  if (inFlightEvaluations.has(key)) {
    throw new ApiError(
      409,
      'An evaluation for this answer is already in progress.',
      'EVALUATION_IN_PROGRESS'
    )
  }
  inFlightEvaluations.add(key)
  return () => inFlightEvaluations.delete(key)
}

export function saveEvaluationResult(interviewId, answer, evaluation) {
  const session = sessionStore.get(interviewId)
  if (!session) {
    throw new ApiError(404, 'Interview session not found.', 'INTERVIEW_NOT_FOUND')
  }

  session.evaluationsById.set(evaluation.evaluationId, evaluation)
  answer.aiScored = true
  answer.evaluationStatus = 'completed'
  answer.evaluationId = evaluation.evaluationId
  answer.overallScore = evaluation.overallScore
  session.updatedAt = new Date().toISOString()
  void syncSessionToDatabase(session)

  return evaluation
}

export function getInterviewEvaluations(interviewId) {
  const session = sessionStore.get(interviewId)
  if (!session) {
    throw new ApiError(
      404,
      `Interview session '${interviewId}' was not found.`,
      'INTERVIEW_NOT_FOUND'
    )
  }

  const answers = Array.from(session.answersByQuestionId.values()).sort(
    (a, b) => a.questionNumber - b.questionNumber
  )

  const evaluations = Array.from(session.evaluationsById.values()).sort(
    (a, b) => a.questionNumber - b.questionNumber
  )

  const scored = evaluations.map((e) => e.overallScore)
  const averageScore =
    scored.length > 0
      ? Math.round((scored.reduce((acc, s) => acc + s, 0) / scored.length) * 10) /
        10
      : null

  return {
    interviewId: session.interviewId,
    temporarySession: true,
    authenticated: false,
    metadata: session.metadata,
    totalAnswers: answers.length,
    evaluatedCount: evaluations.length,
    pendingCount: Math.max(0, answers.length - evaluations.length),
    averageScore,
    answers: answers.map((a) => ({
      answerId: a.answerId,
      questionId: a.questionId,
      questionNumber: a.questionNumber,
      questionPrompt: a.questionPrompt,
      category: a.category,
      answerText: a.answerText,
      wordCount: a.wordCount,
      inputMethod: a.inputMethod,
      evaluationStatus: a.evaluationStatus,
      evaluationId: a.evaluationId,
      overallScore: a.overallScore,
      submittedAt: a.submittedAt,
    })),
    evaluations,
  }
}

export function getEvaluationById(interviewId, evaluationId) {
  const session = sessionStore.get(interviewId)
  if (!session) {
    throw new ApiError(
      404,
      `Interview session '${interviewId}' was not found.`,
      'INTERVIEW_NOT_FOUND'
    )
  }

  const evaluation = session.evaluationsById.get(evaluationId)
  if (!evaluation || evaluation.interviewId !== interviewId) {
    throw new ApiError(
      404,
      `Evaluation '${evaluationId}' was not found for interview '${interviewId}'.`,
      'EVALUATION_NOT_FOUND'
    )
  }

  return evaluation
}

export function listSessionHistory({ page = 1, limit = 20 } = {}) {
  const all = Array.from(sessionStore.values())
    .map((session) => {
      const answers = Array.from(session.answersByQuestionId.values())
      const evaluations = Array.from(session.evaluationsById.values())
      const averageScore =
        evaluations.length > 0
          ? Math.round(
              (evaluations.reduce((s, e) => s + e.overallScore, 0) /
                evaluations.length) *
                10
            ) / 10
          : null

      return {
        interviewId: session.interviewId,
        temporarySession: true,
        authenticated: false,
        role: session.metadata.role,
        experience: session.metadata.experience,
        interviewType: session.metadata.interviewType,
        difficulty: session.metadata.difficulty,
        totalQuestions: session.totalQuestions,
        answeredCount: answers.length,
        evaluatedCount: evaluations.length,
        pendingEvaluations: Math.max(0, answers.length - evaluations.length),
        averageScore,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      }
    })
    .filter((s) => s.answeredCount > 0)
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))

  const totalItems = all.length
  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  const start = (page - 1) * limit
  return {
    items: all.slice(start, start + limit),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasMore: page < totalPages,
    },
  }
}

export function getAllSessionRecords() {
  return Array.from(sessionStore.values())
}

export function getSessionRecordById(interviewId) {
  return sessionStore.get(interviewId) || null
}

export function setImprovementActivityStatus(activityId, completed) {
  if (completed) {
    completedActivityIds.add(activityId)
  } else {
    completedActivityIds.delete(activityId)
  }
  return Array.from(completedActivityIds)
}

export function getCompletedActivityIds() {
  return completedActivityIds
}

export function clearSessionStoreForTesting() {
  sessionStore.clear()
  inFlightEvaluations.clear()
  inFlightAnswerSaves.clear()
  completedActivityIds.clear()
}
