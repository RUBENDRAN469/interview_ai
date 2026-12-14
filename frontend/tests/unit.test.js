import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import {
  DEFAULT_SETUP_STATE,
  categorySlugToType,
} from '../src/features/interviewSetup/constants.js'
import {
  buildConfigurationPayload,
  validateResumeFile,
  validateSetupState,
} from '../src/features/interviewSetup/validation.js'
import {
  DEFAULT_PAUSE_THRESHOLDS,
  computeSpeakingMetrics,
  createPauseTracker,
  segmentTranscriptWithFillers,
} from '../src/features/voiceCoach/voiceMetrics.js'
import {
  assembleStructuredAnswer,
  extractSuggestedTopicsFromQuestion,
  inferFrameworkFromCategory,
  parseSafeMarkdown,
  stripUnsafeHtml,
} from '../src/features/copilot/copilotHelpers.js'
import {
  DEMO_CONFIGURATION,
  DEMO_EVALUATION_REPORT,
  DEMO_QUESTIONS,
} from '../src/features/demo/demoWalkthroughData.js'
import { extractInterviewIdFromUrl } from '../src/services/apiClient.js'
import { extractApiErrorInfo } from '../src/services/apiError.js'

describe('Frontend Unit & Security Bundle Checks', () => {
  it('validates interview setup roles, custom roles, and resume files', () => {
    assert.equal(categorySlugToType('system-design'), 'System Design')
    assert.equal(validateSetupState(DEFAULT_SETUP_STATE).isValid, true)
    assert.equal(
      validateSetupState({
        ...DEFAULT_SETUP_STATE,
        selectedRolePreset: 'Custom Role',
        customRole: 'Custom Role',
      }).isValid,
      false
    )
    assert.equal(
      validateSetupState({
        ...DEFAULT_SETUP_STATE,
        selectedRolePreset: 'Custom Role',
        customRole: 'Staff Platform Engineer',
      }).isValid,
      true
    )
    assert.equal(
      validateResumeFile({ name: 'cv.pdf', size: 2048, type: 'application/pdf' }).valid,
      true
    )
    assert.equal(
      validateResumeFile({ name: 'bad.exe', size: 1024, type: '' }).valid,
      false
    )
    assert.equal(
      validateResumeFile({ name: 'huge.docx', size: 6 * 1024 * 1024, type: '' }).valid,
      false
    )

    const payload = buildConfigurationPayload(DEFAULT_SETUP_STATE)
    assert.equal(payload.personality, 'Professional Recruiter')
  })

  it('computes voice speaking speed, filler highlights, and pause intervals', () => {
    const metrics = computeSpeakingMetrics(
      'Um I basically built React APIs, you know, so it works cleanly.',
      30,
      [110, 130]
    )
    assert.equal(metrics.totalWords, 12)
    assert.equal(metrics.wpm, 24)
    assert.equal(metrics.totalFillerCount, 4)
    assert.equal(metrics.fillerFrequencyPer100Words, 33.3)
    assert.equal(metrics.wpmVariation, 10)

    const segments = segmentTranscriptWithFillers('Um hello you know world')
    assert.equal(segments.filter((s) => s.isFiller).length, 2)

    const tracker = createPauseTracker(DEFAULT_PAUSE_THRESHOLDS)
    tracker.pushFrame(0.25, 1000)
    tracker.pushFrame(0.01, 2000)
    tracker.pushFrame(0.01, 3500)
    tracker.pushFrame(0.25, 5000)
    const pauses = tracker.finalize(6000)
    assert.equal(pauses.significantPauses, 1)
    assert.equal(pauses.longPauses, 1)
    assert.equal(pauses.averagePauseDurationSeconds, 3)
  })

  it('safely parses Markdown without HTML/script execution and builds structured answer outlines', () => {
    const clean = stripUnsafeHtml(
      '## Approach\nUse **memoization**<script>alert("xss")</script> & <img onerror=x src=x> `O(n)`'
    )
    assert.equal(clean.includes('<script>'), false)
    assert.equal(clean.includes('<img'), false)

    const blocks = parseSafeMarkdown('## Approach\n- First step\n- Second step\n\n```js\nconst x = 1\n```')
    assert.equal(blocks[0].type, 'heading')
    assert.equal(blocks[1].type, 'ul')
    assert.equal(blocks[1].items.length, 2)
    assert.equal(blocks[2].type, 'codeblock')
    assert.equal(blocks[2].lang, 'js')

    assert.equal(inferFrameworkFromCategory('Behavioural'), 'star')
    assert.equal(inferFrameworkFromCategory('Coding'), 'coding')
    assert.equal(inferFrameworkFromCategory('System Design'), 'system_design')
    assert.equal(inferFrameworkFromCategory('Technical'), 'technical')

    const assembled = assembleStructuredAnswer('star', {
      situation: 'Latency spiked on checkout API.',
      action: 'Added Redis cache.',
      result: 'Cut p95 from 800ms to 120ms.',
    })
    assert.ok(assembled.includes('Situation: Latency spiked on checkout API.'))
    assert.ok(assembled.includes('Result: Cut p95 from 800ms to 120ms.'))

    const topics = extractSuggestedTopicsFromQuestion(
      'How do React hooks interact with REST APIs in Node.js?'
    )
    assert.ok(topics.includes('React'))
    assert.ok(topics.includes('Node.js'))
    assert.ok(topics.includes('APIs'))
  })

  it('isolates Hackathon Demo Mode sample fixtures with DEMO DATA flags and valid rubric weights', () => {
    assert.equal(DEMO_CONFIGURATION.isDemoData, true)
    assert.equal(DEMO_EVALUATION_REPORT.isDemoData, true)
    assert.ok(DEMO_QUESTIONS.length >= 2)
    assert.ok(DEMO_EVALUATION_REPORT.improvedSampleAnswer.includes('DEMO EXAMPLE'))

    const totalWeight = DEMO_EVALUATION_REPORT.criteria.reduce(
      (acc, c) => acc + c.weightPercent,
      0
    )
    assert.equal(totalWeight, 100)

    const weighted = DEMO_EVALUATION_REPORT.criteria.reduce(
      (acc, c) => acc + c.score * (c.weightPercent / 100),
      0
    )
    assert.equal(Math.round(weighted * 10) / 10, DEMO_EVALUATION_REPORT.overallScore)
  })

  it('scopes session token attachment strictly to interview session URLs', () => {
    assert.equal(extractInterviewIdFromUrl('/api/interviews/configure'), null)
    assert.equal(extractInterviewIdFromUrl('/api/interviews/sessions?page=1'), null)
    assert.equal(extractInterviewIdFromUrl('/api/interviews/generate-questions'), null)
    assert.equal(
      extractInterviewIdFromUrl('/api/interviews/cfg_abc-123/answers'),
      'cfg_abc-123'
    )
    assert.equal(
      extractInterviewIdFromUrl('/api/interviews/cfg_abc-123/report/pdf'),
      'cfg_abc-123'
    )
  })

  it('normalizes network, timeout, rate limit, and AI error states without hardcoded port 5000 strings in services', () => {
    const netErr = extractApiErrorInfo({ code: 'ERR_NETWORK' }, 'Fallback', 'http://api.example.com')
    assert.equal(netErr.code, 'NETWORK_ERROR')
    assert.ok(netErr.message.includes('http://api.example.com'))

    const timeoutErr = extractApiErrorInfo({ code: 'ECONNABORTED' }, 'Fallback')
    assert.equal(timeoutErr.code, 'REQUEST_TIMEOUT')
    assert.equal(timeoutErr.statusCode, 504)

    const rateErr = extractApiErrorInfo({ response: { status: 429, data: {} } }, 'Fallback')
    assert.equal(rateErr.code, 'RATE_LIMIT_EXCEEDED')

    const servicesDir = path.resolve('src/services')
    const serviceFiles = fs.readdirSync(servicesDir).filter((f) => f.endsWith('.js'))
    for (const file of serviceFiles) {
      if (file === 'apiClient.js') continue
      const txt = fs.readFileSync(path.join(servicesDir, file), 'utf8')
      assert.equal(txt.includes('port 5000'), false, `${file} should not hardcode port 5000`)
    }
  })

  it('does not embed backend secret variable names in built frontend bundle when dist exists', () => {
    const distAssetsDir = path.resolve('dist/assets')
    if (!fs.existsSync(distAssetsDir)) return

    const jsFiles = fs
      .readdirSync(distAssetsDir)
      .filter((f) => f.endsWith('.js'))

    for (const file of jsFiles) {
      const content = fs.readFileSync(path.join(distAssetsDir, file), 'utf8')
      assert.equal(
        content.includes('MONGODB_URI'),
        false,
        `Frontend bundle ${file} must not contain MONGODB_URI`
      )
      assert.equal(
        content.includes('AI_API_KEY'),
        false,
        `Frontend bundle ${file} must not contain AI_API_KEY`
      )
    }
  })
})
