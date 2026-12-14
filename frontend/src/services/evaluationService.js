import { API_BASE_URL, apiClient } from './apiClient'
import { extractApiErrorInfo } from './apiError'

function parseEvaluationError(err, fallback) {
  return extractApiErrorInfo(err, fallback, API_BASE_URL)
}

export async function requestAnswerEvaluation(
  interviewId,
  answerId,
  context = {}
) {
  try {
    const response = await apiClient.post(
      `/api/interviews/${encodeURIComponent(interviewId)}/answers/${encodeURIComponent(answerId)}/evaluate`,
      context,
      { timeout: 25000 }
    )
    return {
      ok: true,
      data: response.data?.data,
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseEvaluationError(err, 'Failed to evaluate submitted answer.'),
    }
  }
}

export async function fetchInterviewEvaluations(interviewId) {
  try {
    const response = await apiClient.get(
      `/api/interviews/${encodeURIComponent(interviewId)}/evaluations`
    )
    return {
      ok: true,
      data: response.data?.data,
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseEvaluationError(err, 'Failed to load interview evaluations.'),
    }
  }
}

export async function fetchEvaluationById(interviewId, evaluationId) {
  try {
    const response = await apiClient.get(
      `/api/interviews/${encodeURIComponent(interviewId)}/evaluations/${encodeURIComponent(evaluationId)}`
    )
    return {
      ok: true,
      data: response.data?.data,
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseEvaluationError(err, 'Failed to load evaluation record.'),
    }
  }
}

export async function fetchInterviewSessionsHistory() {
  try {
    const response = await apiClient.get('/api/interviews/sessions')
    return {
      ok: true,
      data: response.data?.data,
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseEvaluationError(err, 'Failed to load interview history.'),
    }
  }
}
