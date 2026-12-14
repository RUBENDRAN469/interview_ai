import crypto from 'node:crypto'
import { registerConfiguredSession } from './interviewSession.service.js'

export function buildInterviewConfiguration(validatedInput) {
  const configurationId = `cfg_${crypto.randomUUID()}`

  const normalizedConfig = {
    role: validatedInput.role.trim(),
    experience: validatedInput.experience,
    interviewType: validatedInput.interviewType,
    difficulty: validatedInput.difficulty,
    duration: validatedInput.duration,
    questionCount: validatedInput.questionCount,
    language: validatedInput.language,
    personality: validatedInput.personality,
    jobDescription: validatedInput.jobDescription?.trim() || '',
    resumeAttached: Boolean(validatedInput.resume),
    ...(validatedInput.resume
      ? {
          resumeMeta: {
            fileName: validatedInput.resume.fileName,
            fileSizeBytes: validatedInput.resume.fileSizeBytes,
          },
        }
      : {}),
  }

  const session = registerConfiguredSession(configurationId, normalizedConfig)

  return {
    configurationId,
    sessionToken: session.sessionToken,
    status: 'validated',
    milestoneGate: 'Milestone 6 - Evaluation Ready',
    questionsGenerated: false,
    estimatedMinutesPerQuestion: Number(
      (normalizedConfig.duration / normalizedConfig.questionCount).toFixed(1)
    ),
    configuredAt: new Date().toISOString(),
    configuration: normalizedConfig,
  }
}
