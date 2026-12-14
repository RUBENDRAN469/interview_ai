import { API_BASE_URL, apiClient } from './apiClient'
import { formatApiErrorMessage } from './apiError'

function extractError(err, fallback) {
  return formatApiErrorMessage(err, fallback, API_BASE_URL)
}

export async function fetchAnalyticsOverview(filters = {}) {
  try {
    const response = await apiClient.get('/api/analytics/overview', {
      params: filters,
    })
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: extractError(err, 'Failed to load analytics overview.'),
    }
  }
}

export async function fetchAnalyticsPerformance(filters = {}) {
  try {
    const response = await apiClient.get('/api/analytics/performance', {
      params: filters,
    })
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: extractError(err, 'Failed to load performance breakdown.'),
    }
  }
}

export async function fetchImprovementPlan(filters = {}) {
  try {
    const response = await apiClient.get('/api/analytics/improvement-plan', {
      params: filters,
    })
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: extractError(err, 'Failed to load improvement plan.'),
    }
  }
}

export async function togglePracticeActivity(activityId, completed) {
  try {
    const response = await apiClient.patch(
      `/api/analytics/improvement-plan/activities/${encodeURIComponent(activityId)}`,
      { completed }
    )
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: extractError(err, 'Failed to update practice activity status.'),
    }
  }
}

export async function fetchInterviewFinalReport(interviewId) {
  try {
    const response = await apiClient.get(
      `/api/interviews/${encodeURIComponent(interviewId)}/report`
    )
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: extractError(err, 'Failed to load final interview report.'),
    }
  }
}

export async function downloadInterviewReportPdf(interviewId) {
  try {
    const response = await apiClient.get(
      `/api/interviews/${encodeURIComponent(interviewId)}/report/pdf`,
      { responseType: 'blob' }
    )
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `InterviewIQ-Report-${interviewId}.pdf`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
    return { ok: true, error: null }
  } catch (err) {
    let blobMessage = null
    if (err.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text()
        const parsed = JSON.parse(text)
        blobMessage = parsed?.error?.message || null
      } catch {
        blobMessage = null
      }
    }
    return {
      ok: false,
      error: blobMessage || extractError(err, 'Failed to download PDF report.'),
    }
  }
}
