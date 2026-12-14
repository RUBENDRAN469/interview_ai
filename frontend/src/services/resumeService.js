import { API_BASE_URL, apiClient } from './apiClient'
import { extractApiErrorInfo } from './apiError'

function parseApiError(err, fallback) {
  return extractApiErrorInfo(err, fallback, API_BASE_URL)
}

export async function analyzeResumeFile(file, { targetRole = '', onProgress } = {}) {
  try {
    const formData = new FormData()
    formData.append('resume', file)
    if (targetRole.trim()) {
      formData.append('targetRole', targetRole.trim())
    }

    const response = await apiClient.post('/api/resume/analyze', formData, {
      headers: { 'Content-Type': undefined },
      timeout: 25000,
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const pct = Math.min(
            95,
            Math.round((progressEvent.loaded / progressEvent.total) * 100)
          )
          onProgress(pct)
        }
      },
    })

    onProgress?.(100)
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseApiError(err, 'Failed to analyze resume file.'),
    }
  }
}

export async function clearServerResumeAnalysis(analysisId) {
  if (!analysisId) return { ok: true }
  try {
    await apiClient.delete(`/api/resume/${encodeURIComponent(analysisId)}`)
    return { ok: true }
  } catch {
    return { ok: false }
  }
}

export async function matchResumeWithJob({
  analysisId,
  resumeFacts,
  jobDescription,
  targetRole = '',
}) {
  try {
    const response = await apiClient.post(
      '/api/resume/match-job',
      {
        ...(analysisId ? { analysisId } : {}),
        ...(resumeFacts ? { resumeFacts } : {}),
        jobDescription,
        targetRole,
      },
      { timeout: 20000 }
    )
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseApiError(err, 'Failed to match resume against job description.'),
    }
  }
}
