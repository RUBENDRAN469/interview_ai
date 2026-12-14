import { getDemoQuestions } from '../features/interviewRoom/demoQuestions'
import { API_BASE_URL, apiClient } from './apiClient'
import { extractApiErrorInfo } from './apiError'

export async function fetchInterviewQuestions({
  category = 'Technical',
  difficulty,
  role = 'Software Engineer',
  count = 5,
} = {}) {
  try {
    const response = await apiClient.get('/api/questions', {
      params: {
        category,
        ...(difficulty ? { difficulty } : {}),
        role,
        count,
      },
    })

    const data = response.data?.data
    return {
      ok: true,
      source: 'backend',
      isDemoContent: Boolean(data?.isDemoContent ?? true),
      aiGenerated: Boolean(data?.aiGenerated ?? false),
      questions: data?.questions || [],
      error: null,
    }
  } catch (err) {
    const fallbackQuestions = getDemoQuestions({
      interviewType: category,
      role,
      questionCount: count,
    }).map((q) => ({
      id: q.id,
      number: q.number,
      category: q.category,
      difficulty: difficulty || 'Medium',
      prompt: q.text,
      hint: 'Speak clearly or type your structured answer below.',
      isDemo: true,
      source: 'local_demo_fallback',
    }))

    return {
      ok: false,
      source: 'local_fallback',
      isDemoContent: true,
      aiGenerated: false,
      questions: fallbackQuestions,
      error:
        err.code === 'ERR_NETWORK'
          ? 'Backend unreachable; loaded local demo question bank.'
          : err.message || 'Unable to load questions from API; using local demo questions.',
    }
  }
}

export async function generatePersonalizedQuestionsRequest(payload) {
  try {
    const response = await apiClient.post(
      '/api/interviews/generate-questions',
      payload,
      { timeout: 25000 }
    )
    const data = response.data?.data
    return {
      ok: true,
      data,
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: extractApiErrorInfo(
        err,
        'Personalized question generation failed.',
        API_BASE_URL
      ),
    }
  }
}

export async function requestAdaptiveFollowUp(interviewId, payload) {
  try {
    const response = await apiClient.post(
      `/api/interviews/${encodeURIComponent(interviewId)}/follow-up`,
      payload,
      { timeout: 20000 }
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
      error: extractApiErrorInfo(
        err,
        'Follow-up generation unavailable.',
        API_BASE_URL
      ),
    }
  }
}
