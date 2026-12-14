import {
  DURATION_OPTIONS,
  EXPERIENCE_LEVELS,
  INTERVIEW_TYPES,
  LANGUAGE_OPTIONS,
  MAX_JOB_DESCRIPTION_CHARS,
  MAX_RESUME_BYTES,
  PERSONALITY_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  DIFFICULTY_LEVELS,
} from './constants.js'

const ALLOWED_RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function validateResumeFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' }
  }

  const name = file.name || ''
  const hasValidExtension = /\.(pdf|docx)$/i.test(name)
  const hasValidMime = !file.type || ALLOWED_RESUME_MIME_TYPES.has(file.type)

  if (!hasValidExtension || !hasValidMime) {
    return {
      valid: false,
      error: 'Unsupported format. Please upload a PDF or DOCX file.',
    }
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'Selected file appears to be empty.',
    }
  }

  if (file.size > MAX_RESUME_BYTES) {
    return {
      valid: false,
      error: `File exceeds the 5 MB limit (${formatFileSize(file.size)} selected).`,
    }
  }

  return {
    valid: true,
    error: null,
    metadata: {
      fileName: name,
      fileSizeBytes: file.size,
      mimeType: file.type || '',
    },
  }
}

export function resolveEffectiveRole(state) {
  if (state.selectedRolePreset === 'Custom Role') {
    return state.customRole.trim()
  }
  return state.selectedRolePreset.trim()
}

export function validateSetupState(state) {
  const errors = {}
  const effectiveRole = resolveEffectiveRole(state)

  if (!state.selectedRolePreset) {
    errors.role = 'Please select a job role.'
  } else if (state.selectedRolePreset === 'Custom Role') {
    if (!effectiveRole) {
      errors.customRole = 'Please enter your custom job role title.'
    } else if (effectiveRole.length < 2) {
      errors.customRole = 'Custom role must be at least 2 characters.'
    } else if (effectiveRole.length > 80) {
      errors.customRole = 'Custom role must be 80 characters or fewer.'
    } else if (effectiveRole.toLowerCase() === 'custom role') {
      errors.customRole = 'Please enter a specific role title instead of "Custom Role".'
    } else if (!/[a-zA-Z0-9]/.test(effectiveRole)) {
      errors.customRole = 'Custom role must include letters or numbers.'
    }
  }

  if (!EXPERIENCE_LEVELS.some((e) => e.value === state.experience)) {
    errors.experience = 'Please select an experience level.'
  }

  if (!INTERVIEW_TYPES.some((t) => t.value === state.interviewType)) {
    errors.interviewType = 'Please select an interview type.'
  }

  if (!DIFFICULTY_LEVELS.some((d) => d.value === state.difficulty)) {
    errors.difficulty = 'Please select a difficulty level.'
  }

  if (!DURATION_OPTIONS.includes(state.duration)) {
    errors.duration = 'Please select a valid duration.'
  }

  if (!QUESTION_COUNT_OPTIONS.includes(state.questionCount)) {
    errors.questionCount = 'Please select a valid question count.'
  }

  if (!LANGUAGE_OPTIONS.some((l) => l.value === state.language)) {
    errors.language = 'Please select a language.'
  }

  if (!PERSONALITY_OPTIONS.some((p) => p.value === state.personality)) {
    errors.personality = 'Please select an interviewer personality.'
  }

  if (state.jobDescription.length > MAX_JOB_DESCRIPTION_CHARS) {
    errors.jobDescription = `Job description must not exceed ${MAX_JOB_DESCRIPTION_CHARS} characters.`
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export function buildConfigurationPayload(state) {
  return {
    role: resolveEffectiveRole(state),
    experience: state.experience,
    interviewType: state.interviewType,
    difficulty: state.difficulty,
    duration: state.duration,
    questionCount: state.questionCount,
    language: state.language,
    personality: state.personality,
    jobDescription: state.jobDescription.trim(),
    ...(state.resume ? { resume: state.resume } : {}),
  }
}
