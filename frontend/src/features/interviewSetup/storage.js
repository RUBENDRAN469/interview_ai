import { DEFAULT_SETUP_STATE } from './constants.js'

const DRAFT_STORAGE_KEY = 'interviewiq_setup_draft_v1'
const ACTIVE_CONFIG_STORAGE_KEY = 'interviewiq_active_configuration_v1'
const SESSION_TOKENS_STORAGE_KEY = 'interviewiq_session_tokens_v1'
const RESUME_ANALYSIS_STORAGE_KEY = 'interviewiq_resume_analysis_v1'

export function loadDraftConfig(categoryOverride = null) {
  let base = { ...DEFAULT_SETUP_STATE }
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      base = { ...base, ...parsed }
    }
  } catch {
    // Ignore corrupt or unavailable sessionStorage
  }

  // Normalize Milestone 3 short personality labels to Milestone 8 canonical names
  const legacyMap = {
    Friendly: 'Friendly Mentor',
    Professional: 'Professional Recruiter',
    Strict: 'Strict Technical Interviewer',
  }
  if (legacyMap[base.personality]) {
    base.personality = legacyMap[base.personality]
  }

  if (categoryOverride) {
    base.interviewType = categoryOverride
  }

  return base
}

export function saveResumeAnalysisSession(analysis) {
  try {
    if (!analysis) {
      sessionStorage.removeItem(RESUME_ANALYSIS_STORAGE_KEY)
    } else {
      sessionStorage.setItem(
        RESUME_ANALYSIS_STORAGE_KEY,
        JSON.stringify(analysis)
      )
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadResumeAnalysisSession() {
  try {
    const raw = sessionStorage.getItem(RESUME_ANALYSIS_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveDraftConfig(state) {
  try {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

export function saveActiveConfiguration(responsePayload) {
  try {
    sessionStorage.setItem(
      ACTIVE_CONFIG_STORAGE_KEY,
      JSON.stringify(responsePayload)
    )
    if (responsePayload?.configurationId && responsePayload?.sessionToken) {
      const existingRaw = sessionStorage.getItem(SESSION_TOKENS_STORAGE_KEY)
      const existingMap = existingRaw ? JSON.parse(existingRaw) : {}
      existingMap[responsePayload.configurationId] = responsePayload.sessionToken
      sessionStorage.setItem(
        SESSION_TOKENS_STORAGE_KEY,
        JSON.stringify(existingMap)
      )
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getSessionTokenForInterview(interviewId) {
  if (!interviewId) return null
  try {
    const tokensRaw = sessionStorage.getItem(SESSION_TOKENS_STORAGE_KEY)
    if (tokensRaw) {
      const tokensMap = JSON.parse(tokensRaw)
      if (tokensMap?.[interviewId]) {
        return tokensMap[interviewId]
      }
    }
    const activeRaw = sessionStorage.getItem(ACTIVE_CONFIG_STORAGE_KEY)
    if (activeRaw) {
      const active = JSON.parse(activeRaw)
      if (active?.configurationId === interviewId && active?.sessionToken) {
        return active.sessionToken
      }
    }
  } catch {
    // Ignore storage errors
  }
  return null
}

export function loadActiveConfiguration() {
  try {
    const raw = sessionStorage.getItem(ACTIVE_CONFIG_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
