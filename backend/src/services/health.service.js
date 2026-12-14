import os from 'node:os'
import { inspectDatabaseHealth } from '../config/database.js'
import { env } from '../config/env.js'
import { aiService } from './ai/aiService.js'

export function getApiMetadata() {
  return {
    name: 'InterviewIQ AI API',
    version: '1.0.0',
    milestone: 'Milestone 12 - Production Ready API',
    environment: env.nodeEnv,
    endpoints: [
      { method: 'GET', path: '/api', description: 'API metadata and capability summary' },
      { method: 'GET', path: '/api/health', description: 'Service uptime and runtime health' },
      { method: 'GET', path: '/api/health/database', description: 'MongoDB connection & ping status' },
      { method: 'GET', path: '/api/health/ai', description: 'AI provider configuration & readiness status' },
      { method: 'POST', path: '/api/interviews/configure', description: 'Validate and prepare interview setup configuration' },
      { method: 'GET', path: '/api/questions', description: 'Load demo interview questions filtered by category, role, and count' },
      { method: 'POST', path: '/api/interviews/:interviewId/answers', description: 'Validate and store submitted text answers for a session' },
      { method: 'GET', path: '/api/interviews/sessions', description: 'List temporary interview sessions and evaluation summaries' },
      { method: 'GET', path: '/api/interviews/:interviewId/progress', description: 'Retrieve completed and remaining question progress' },
      { method: 'POST', path: '/api/interviews/:interviewId/answers/:answerId/evaluate', description: 'Run AI evaluation and weighted scoring on a submitted answer' },
      { method: 'GET', path: '/api/interviews/:interviewId/evaluations', description: 'Retrieve evaluations and status for an interview session' },
      { method: 'GET', path: '/api/interviews/:interviewId/evaluations/:evaluationId', description: 'Retrieve one specific evaluation belonging to an interview' },
      { method: 'GET', path: '/api/interviews/:interviewId/report', description: 'Retrieve final interview report with question-level feedback' },
      { method: 'GET', path: '/api/interviews/:interviewId/report/pdf', description: 'Download interview report as a PDF document' },
      { method: 'GET', path: '/api/analytics/overview', description: 'Retrieve dashboard analytics summary statistics' },
      { method: 'GET', path: '/api/analytics/performance', description: 'Retrieve category breakdown and score progression series' },
      { method: 'GET', path: '/api/analytics/improvement-plan', description: 'Retrieve personalized practice priorities and activities' },
      { method: 'POST', path: '/api/resume/analyze', description: 'Validate and extract structured facts from PDF/DOCX resume' },
      { method: 'POST', path: '/api/resume/match-job', description: 'Compare extracted resume skills against a job description' },
      { method: 'POST', path: '/api/interviews/generate-questions', description: 'Generate AI-personalized questions from resume, role, and JD' },
      { method: 'POST', path: '/api/interviews/:interviewId/follow-up', description: 'Generate an adaptive follow-up question from candidate answer' },
      { method: 'POST', path: '/api/voice-analysis/sessions', description: 'Create a voice-analysis session without storing raw audio' },
      { method: 'POST', path: '/api/voice-analysis/sessions/:sessionId/results', description: 'Validate and store derived speaking metrics and coach report' },
      { method: 'GET', path: '/api/voice-analysis/sessions', description: 'List completed voice practice and coaching sessions' },
      { method: 'GET', path: '/api/voice-analysis/overview', description: 'Retrieve aggregated speaking statistics across saved sessions' },
      { method: 'POST', path: '/api/copilot/chat', description: 'Practice coaching chat and non-spoiler hints via AI Copilot' },
      { method: 'POST', path: '/api/copilot/explain', description: 'Explain technical interview concepts with examples and common mistakes' },
      { method: 'POST', path: '/api/copilot/answer-plan', description: 'Generate STAR, Technical, Coding, or System Design answer outlines' },
      { method: 'GET', path: '/api/copilot/recommendations', description: 'Retrieve verified performance summary and study recommendations' },
    ],
    security: {
      helmet: true,
      corsConfigured: env.corsOrigins.length > 0,
      rateLimit: {
        windowMs: env.rateLimit.windowMs,
        maxRequests: env.rateLimit.max,
      },
    },
    ai: aiService.getStatus(),
  }
}

export function getSystemHealth({ verbose = false } = {}) {
  const memory = process.memoryUsage()
  const base = {
    status: 'healthy',
    service: 'interviewiq-ai-backend',
    environment: env.nodeEnv,
    uptimeSeconds: Number(process.uptime().toFixed(2)),
    nodeVersion: process.version,
    ai: aiService.getStatus(),
  }

  if (!verbose) {
    return base
  }

  return {
    ...base,
    system: {
      platform: process.platform,
      arch: process.arch,
      cpuCount: os.cpus().length,
      memoryMb: {
        rss: Math.round(memory.rss / 1024 / 1024),
        heapTotal: Math.round(memory.heapTotal / 1024 / 1024),
        heapUsed: Math.round(memory.heapUsed / 1024 / 1024),
      },
    },
  }
}

export async function getDatabaseHealth() {
  return inspectDatabaseHealth()
}

export function getAiHealth() {
  const status = aiService.getStatus()
  return {
    configured: Boolean(status.configured),
    provider: status.provider || 'unconfigured',
    model: status.model || null,
    isolated: Boolean(status.isolated),
    timeoutMs: env.ai.timeoutMs,
    supportedProviders: ['openai', 'gemini', 'anthropic'],
    status: status.configured ? 'configured' : 'unconfigured',
    message: status.message,
  }
}
