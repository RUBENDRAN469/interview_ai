import { getInterviewFinalReport } from '../services/analytics.service.js'
import { evaluateSubmittedAnswer } from '../services/aiEvaluation.service.js'
import { generateAdaptiveFollowUp } from '../services/followUp.service.js'
import { buildInterviewConfiguration } from '../services/interviewConfig.service.js'
import { generatePersonalizedQuestions } from '../services/questionGenerator.service.js'
import { buildInterviewReportPdfBuffer } from '../services/reportPdf.service.js'
import { getStoredResumeAnalysis } from '../services/resumeAnalyzer.service.js'
import {
  acquireAnswerSubmissionLock,
  acquireEvaluationLock,
  assertSessionOwnership,
  findSessionAnswer,
  getEvaluationById,
  getExistingEvaluationForAnswer,
  getInterviewEvaluations,
  getInterviewProgress as readInterviewProgress,
  listSessionHistory,
  saveEvaluationResult,
  saveInterviewAnswer,
} from '../services/interviewSession.service.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export function configureInterview(req, res) {
  const validatedBody = req.validated?.body
  const result = buildInterviewConfiguration(validatedBody)

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Interview configuration validated successfully',
    data: result,
  })
}

export function submitInterviewAnswer(req, res) {
  const { interviewId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const answerPayload = req.validated.body
  const releaseLock = acquireAnswerSubmissionLock(
    interviewId,
    answerPayload.questionId
  )
  try {
    const result = saveInterviewAnswer(interviewId, answerPayload)

    return sendSuccess(res, {
      statusCode: result.isUpdate ? 200 : 201,
      message: result.isUpdate
        ? 'Interview answer updated successfully'
        : 'Interview answer submitted successfully',
      data: result,
    })
  } finally {
    releaseLock()
  }
}

export function getInterviewProgress(req, res) {
  const { interviewId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const totalQuestions = req.validated?.query?.totalQuestions
  const progress = readInterviewProgress(interviewId, totalQuestions)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Interview progress retrieved successfully',
    data: progress,
  })
}

export function getInterviewSessions(req, res) {
  const { page = 1, limit = 20 } = req.validated?.query || {}
  const result = listSessionHistory({ page, limit })
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Temporary interview sessions retrieved',
    data: {
      temporarySession: true,
      authenticated: false,
      sessions: result.items,
      pagination: result.pagination,
    },
  })
}

export const evaluateAnswer = asyncHandler(async (req, res) => {
  const { interviewId, answerId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const contextBody = req.validated?.body || {}

  const { session, answer } = findSessionAnswer(interviewId, answerId)
  if (!session || !answer) {
    throw new ApiError(
      404,
      `Submitted answer '${answerId}' was not found for interview '${interviewId}'.`,
      'ANSWER_NOT_FOUND'
    )
  }

  if (!contextBody.forceReevaluate) {
    const existingEval = getExistingEvaluationForAnswer(interviewId, answer)
    if (existingEval) {
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Existing evaluation retrieved for this answer',
        data: {
          cached: true,
          evaluation: existingEval,
        },
      })
    }
  }

  const releaseLock = acquireEvaluationLock(interviewId, answer.answerId)
  try {
    const evaluation = await evaluateSubmittedAnswer({
      interviewId,
      answerId: answer.answerId,
      questionId: answer.questionId,
      questionNumber: answer.questionNumber,
      questionPrompt: answer.questionPrompt,
      answerText: answer.answerText,
      role: contextBody.role || session.metadata.role,
      experience: contextBody.experience || session.metadata.experience,
      category:
        contextBody.category ||
        answer.category ||
        session.metadata.interviewType,
      difficulty: contextBody.difficulty || session.metadata.difficulty,
      language: contextBody.language || session.metadata.language,
      personality: contextBody.personality || session.metadata.personality,
    })

    saveEvaluationResult(interviewId, answer, evaluation)

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Answer evaluated successfully',
      data: {
        cached: false,
        evaluation,
      },
    })
  } finally {
    releaseLock()
  }
})

export function listInterviewEvaluations(req, res) {
  const { interviewId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const data = getInterviewEvaluations(interviewId)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Interview evaluations retrieved successfully',
    data,
  })
}

export function getInterviewEvaluationDetail(req, res) {
  const { interviewId, evaluationId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const evaluation = getEvaluationById(interviewId, evaluationId)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Evaluation retrieved successfully',
    data: evaluation,
  })
}

export const getInterviewReport = asyncHandler(async (req, res) => {
  const { interviewId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const report = await getInterviewFinalReport(interviewId)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Final interview report retrieved successfully',
    data: report,
  })
})

export const downloadInterviewReportPdf = asyncHandler(async (req, res) => {
  const { interviewId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const report = await getInterviewFinalReport(interviewId)
  const pdfBuffer = buildInterviewReportPdfBuffer(report)

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="InterviewIQ-Report-${interviewId}.pdf"`
  )
  res.setHeader('Content-Length', pdfBuffer.length)
  return res.status(200).send(pdfBuffer)
})

export const generateQuestions = asyncHandler(async (req, res) => {
  const body = req.validated.body
  const storedResume = body.analysisId
    ? getStoredResumeAnalysis(body.analysisId)
    : null

  const result = await generatePersonalizedQuestions({
    ...body,
    resumeAnalysis: storedResume || body.resumeAnalysis || null,
  })

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Personalized interview questions generated',
    data: result,
  })
})

export const requestFollowUp = asyncHandler(async (req, res) => {
  const { interviewId } = req.validated.params
  assertSessionOwnership(interviewId, req.get('x-session-token'))
  const body = req.validated.body

  const result = await generateAdaptiveFollowUp({
    interviewId,
    ...body,
  })

  return sendSuccess(res, {
    statusCode: 200,
    message: result.shouldAskFollowUp
      ? 'Adaptive follow-up question generated'
      : 'No follow-up question needed',
    data: result,
  })
})
