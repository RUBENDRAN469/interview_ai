import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { aiService } from '../src/services/ai/aiService.js'
import { evaluateSubmittedAnswer } from '../src/services/aiEvaluation.service.js'

function createSampleResumePdfBuffer() {
  const lines = [
    'Alex Candidate - Full Stack Developer',
    'Technical Skills',
    'JavaScript, TypeScript, React, Node.js, Express, MongoDB, Docker, Git',
    'Soft Skills: Communication, Problem Solving, Teamwork',
    'Projects',
    'InterviewIQ AI - Built a React and Express platform with REST APIs.',
    'Cloud Task Tracker - Improved query latency by 35% using MongoDB indexes.',
    'Work Experience',
    'Software Developer Intern at Acme Tech (2025)',
    'Education',
    'B.Tech in Computer Science, Anna University',
    'Certifications',
    'AWS Cloud Practitioner',
  ]

  const ops = ['BT']
  let y = 740
  for (const line of lines) {
    const safe = line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
    ops.push(`/F1 10 Tf 1 0 0 1 48 ${y} Tm (${safe}) Tj`)
    y -= 18
  }
  ops.push('ET')
  const streamStr = ops.join('\n')

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [4 0 R] /Count 1 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R >>',
    `<< /Length ${Buffer.byteLength(streamStr, 'ascii')} >>\nstream\n${streamStr}\nendstream`,
  ]

  const chunks = ['%PDF-1.4\n']
  const offsets = [0]
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(chunks.reduce((s, p) => s + Buffer.byteLength(p, 'ascii'), 0))
    chunks.push(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`)
  }
  const xrefStart = chunks.reduce((s, p) => s + Buffer.byteLength(p, 'ascii'), 0)
  const xref = ['xref\n0 6\n', '0000000000 65535 f \n']
  for (let i = 1; i <= 5; i += 1) {
    xref.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  chunks.push(xref.join(''))
  chunks.push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`)
  return Buffer.from(chunks.join(''), 'ascii')
}

describe('Milestone 8 - Resume Analyzer, JD Matcher, Personalized Questions & Follow-Ups', () => {
  let server
  let baseUrl

  before(async () => {
    const app = createApp()
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address()
        baseUrl = `http://127.0.0.1:${address.port}`
        resolve()
      })
    })
  })

  after(async () => {
    aiService.resetProvider()
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  beforeEach(() => {
    aiService.resetProvider()
  })

  it('POST /api/resume/analyze rejects unsupported, corrupted, encrypted, and oversized files', async () => {
    // 1. Unsupported .txt
    const fdTxt = new FormData()
    fdTxt.append(
      'resume',
      new Blob(['hello world'], { type: 'text/plain' }),
      'resume.txt'
    )
    const rTxt = await fetch(`${baseUrl}/api/resume/analyze`, {
      method: 'POST',
      body: fdTxt,
    })
    assert.equal(rTxt.status, 400)
    assert.equal((await rTxt.json()).error.code, 'UNSUPPORTED_FILE_TYPE')

    // 2. Corrupted PDF (bad magic bytes)
    const fdBadPdf = new FormData()
    fdBadPdf.append(
      'resume',
      new Blob(['NOT_A_PDF_HEADER'], { type: 'application/pdf' }),
      'bad.pdf'
    )
    const rBadPdf = await fetch(`${baseUrl}/api/resume/analyze`, {
      method: 'POST',
      body: fdBadPdf,
    })
    assert.equal(rBadPdf.status, 400)
    assert.equal((await rBadPdf.json()).error.code, 'CORRUPTED_FILE')

    // 3. Encrypted PDF marker
    const fdEnc = new FormData()
    fdEnc.append(
      'resume',
      new Blob(['%PDF-1.4\n1 0 obj\n<< /Encrypt 2 0 R >>\nendobj'], {
        type: 'application/pdf',
      }),
      'locked.pdf'
    )
    const rEnc = await fetch(`${baseUrl}/api/resume/analyze`, {
      method: 'POST',
      body: fdEnc,
    })
    assert.equal(rEnc.status, 400)
    assert.equal((await rEnc.json()).error.code, 'ENCRYPTED_FILE')

    // 4. Oversized > 5 MB
    const fdBig = new FormData()
    fdBig.append(
      'resume',
      new Blob([new Uint8Array(5 * 1024 * 1024 + 50)], {
        type: 'application/pdf',
      }),
      'huge.pdf'
    )
    const rBig = await fetch(`${baseUrl}/api/resume/analyze`, {
      method: 'POST',
      body: fdBig,
    })
    assert.equal(rBig.status, 400)
    assert.equal((await rBig.json()).error.code, 'FILE_TOO_LARGE')
  })

  it('POST /api/resume/analyze extracts grounded facts from valid PDF, separates AI unavailability, and supports DELETE clear', async () => {
    const pdfBuf = createSampleResumePdfBuffer()
    const fd = new FormData()
    fd.append(
      'resume',
      new Blob([pdfBuf], { type: 'application/pdf' }),
      'alex_cv.pdf'
    )
    fd.append('targetRole', 'MERN Stack Developer')

    const res = await fetch(`${baseUrl}/api/resume/analyze`, {
      method: 'POST',
      body: fd,
    })
    assert.equal(res.status, 200)
    const body = await res.json()
    const data = body.data

    assert.equal(data.storedPermanently, false)
    assert.equal(data.fileMetadata.fileName, 'alex_cv.pdf')
    assert.ok(data.extractedFacts.technicalSkills.includes('React'))
    assert.ok(data.extractedFacts.technicalSkills.includes('MongoDB'))
    assert.ok(data.extractedFacts.softSkills.includes('Communication'))
    assert.ok(data.extractedFacts.projects.length >= 1)
    assert.ok(data.extractedFacts.education.length >= 1)
    assert.ok(data.extractedFacts.certifications.length >= 1)
    assert.equal(data.extractedFacts.completeness.score, 100)
    assert.equal(data.aiSuggestions.available, false)

    // Delete/clear temporary analysis
    const delRes = await fetch(`${baseUrl}/api/resume/${data.analysisId}`, {
      method: 'DELETE',
    })
    assert.equal(delRes.status, 200)
    assert.equal((await delRes.json()).data.cleared, true)
  })

  it('POST /api/resume/match-job returns matched, partial, missing skills and advisory disclaimer', async () => {
    const res = await fetch(`${baseUrl}/api/resume/match-job`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetRole: 'Full Stack Developer',
        resumeFacts: {
          technicalSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Docker'],
          softSkills: ['Communication'],
          projects: ['Built REST APIs with Express'],
        },
        jobDescription: [
          'We need a Full Stack Developer with 2+ years of experience.',
          'Responsibilities: Build scalable React UIs and design REST APIs.',
          'Required: React, Node.js, PostgreSQL, Kubernetes, AWS.',
          'Preferred: Next.js experience is a bonus.',
        ].join('\n'),
      }),
    })

    assert.equal(res.status, 200)
    const data = (await res.json()).data

    assert.ok(data.matchedSkills.includes('React'))
    assert.ok(data.matchedSkills.includes('Node.js'))
    assert.ok(data.missingSkills.includes('PostgreSQL'))
    assert.ok(data.missingSkills.includes('AWS'))
    assert.ok(
      data.partiallyMatchedSkills.some((p) => p.skill === 'Kubernetes')
    )
    assert.ok(
      data.partiallyMatchedSkills.some((p) => p.skill === 'Next.js')
    )
    assert.ok(data.suggestedPreparationTopics.length >= 1)
    assert.ok(data.advisoryDisclaimer.includes('not a hiring probability'))
  })

  it('POST /api/interviews/generate-questions refuses when unconfigured and validates AI-generated set when configured', async () => {
    // 1. Unconfigured -> 503
    const unconf = await fetch(`${baseUrl}/api/interviews/generate-questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'MERN Stack Developer',
        experience: 'Fresher',
        interviewType: 'Technical',
        difficulty: 'Medium',
        questionCount: 5,
        language: 'Tamil',
        personality: 'Friendly Mentor',
      }),
    })
    assert.equal(unconf.status, 503)
    assert.equal((await unconf.json()).error.code, 'AI_NOT_CONFIGURED')

    // 2. Configured mock AI
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-gemini', model: 'g-test', configured: true }),
      async generateCompletion() {
        return {
          provider: 'mock-gemini',
          model: 'g-test',
          rawText: JSON.stringify({
            languageSupported: true,
            fallbackLanguageNotice: null,
            questions: [
              {
                questionText: 'In your InterviewIQ AI project, how did you structure Express middleware?',
                category: 'Project-Related',
                difficulty: 'Medium',
                reasonForAsking: 'Grounded in your InterviewIQ AI project.',
                relatedResumeItem: 'InterviewIQ AI',
                evaluationCriteria: ['Clarity', 'Architecture depth'],
              },
              {
                questionText: 'How does MongoDB indexing improve query performance?',
                category: 'Resume-Based',
                difficulty: 'Medium',
                reasonForAsking: 'Validates MongoDB skill on resume.',
                relatedResumeItem: 'MongoDB',
                evaluationCriteria: ['Technical accuracy', 'Trade-offs'],
              },
            ],
          }),
        }
      },
    })

    const genRes = await fetch(`${baseUrl}/api/interviews/generate-questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'MERN Stack Developer',
        experience: 'Fresher',
        interviewType: 'Technical',
        difficulty: 'Medium',
        questionCount: 2,
        language: 'Tamil',
        personality: 'Friendly Mentor',
        resumeAnalysis: {
          extractedFacts: {
            technicalSkills: ['React', 'MongoDB'],
            projects: ['InterviewIQ AI'],
          },
        },
      }),
    })
    assert.equal(genRes.status, 200)
    const genData = (await genRes.json()).data
    assert.equal(genData.isAiGenerated, true)
    assert.equal(genData.personality, 'Friendly Mentor')
    assert.equal(genData.language, 'Tamil')
    assert.equal(genData.questions.length, 2)
    assert.equal(genData.questions[0].relatedResumeItem, 'InterviewIQ AI')
  })

  it('POST /api/interviews/:interviewId/follow-up enforces limits, avoids repeats, and handles unconfigured state', async () => {
    // 1. Duration / question limit reached -> no AI call needed
    const limitRes = await fetch(
      `${baseUrl}/api/interviews/sess_m8_fu/follow-up`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: 'Explain React hooks.',
          answerText: 'Hooks let functional components use state.',
          currentQuestionNumber: 5,
          totalQuestions: 5,
          remainingMinutes: 10,
        }),
      }
    )
    assert.equal(limitRes.status, 200)
    assert.equal((await limitRes.json()).data.shouldAskFollowUp, false)

    // 2. Within limits, unconfigured -> 503
    const unconf = await fetch(
      `${baseUrl}/api/interviews/sess_m8_fu/follow-up`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: 'Explain React hooks.',
          answerText: 'Hooks let functional components use state.',
          currentQuestionNumber: 1,
          totalQuestions: 5,
          remainingMinutes: 15,
        }),
      }
    )
    assert.equal(unconf.status, 503)

    // 3. Configured AI returns follow-up and blocks duplicate if matching previousQuestions
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock', model: 'm1', configured: true }),
      async generateCompletion() {
        return {
          provider: 'mock',
          model: 'm1',
          rawText: JSON.stringify({
            shouldAskFollowUp: true,
            followUpQuestion: 'What happens if you call useState conditionally inside a loop?',
            difficultyAdjustment: 'harder',
            reason: 'Clarifies understanding of React hook rules.',
            languageSupported: true,
          }),
        }
      },
    })

    const fuRes = await fetch(
      `${baseUrl}/api/interviews/sess_m8_fu/follow-up`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: 'Explain React hooks.',
          answerText: 'Hooks let functional components use state.',
          previousQuestions: ['Explain React hooks.'],
          currentQuestionNumber: 1,
          totalQuestions: 5,
          remainingMinutes: 15,
          personality: 'Strict Technical Interviewer',
          language: 'English',
        }),
      }
    )
    assert.equal(fuRes.status, 200)
    const fuData = (await fuRes.json()).data
    assert.equal(fuData.shouldAskFollowUp, true)
    assert.equal(fuData.difficultyAdjustment, 'harder')
    assert.equal(fuData.personality, 'Strict Technical Interviewer')
    assert.ok(fuData.followUpQuestion.prompt.includes('useState'))

    // Duplicate prevention check
    const dupFuRes = await fetch(
      `${baseUrl}/api/interviews/sess_m8_fu/follow-up`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: 'Explain React hooks.',
          answerText: 'Hooks let functional components use state.',
          previousQuestions: [
            'What happens if you call useState conditionally inside a loop?',
          ],
          currentQuestionNumber: 1,
          totalQuestions: 5,
          remainingMinutes: 15,
        }),
      }
    )
    assert.equal(dupFuRes.status, 200)
    assert.equal((await dupFuRes.json()).data.shouldAskFollowUp, false)
  })

  it('evaluation scoring weights remain identical regardless of interviewer personality', async () => {
    const fixedScores = {
      relevance: 80,
      clarity: 80,
      depth: 80,
      structure: 80,
      technicalAccuracy: 80,
    }

    const mockClient = {
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock', model: 'm1' }),
      async generateCompletion() {
        return {
          provider: 'mock',
          model: 'm1',
          rawText: JSON.stringify({
            scores: fixedScores,
            strengths: ['Clear'],
            improvementAreas: ['Add metrics'],
            missingKeyPoints: [],
            explanation: 'Solid response.',
            improvedSampleAnswer: 'Sample answer demonstrating REST principles clearly.',
            practicalTip: 'Add example.',
            starAnalysis: null,
          }),
        }
      },
    }

    const strictEval = await evaluateSubmittedAnswer(
      {
        interviewId: 's1',
        answerId: 'a1',
        questionId: 'q1',
        questionNumber: 1,
        questionPrompt: 'Explain REST.',
        answerText: 'REST uses HTTP verbs.',
        personality: 'Strict Technical Interviewer',
        language: 'Hindi',
      },
      { aiClient: mockClient }
    )

    const friendlyEval = await evaluateSubmittedAnswer(
      {
        interviewId: 's1',
        answerId: 'a2',
        questionId: 'q1',
        questionNumber: 1,
        questionPrompt: 'Explain REST.',
        answerText: 'REST uses HTTP verbs.',
        personality: 'Friendly Mentor',
        language: 'Tamil',
      },
      { aiClient: mockClient }
    )

    assert.equal(strictEval.overallScore, 80)
    assert.equal(friendlyEval.overallScore, 80)
    assert.equal(strictEval.personality, 'Strict Technical Interviewer')
    assert.equal(friendlyEval.language, 'Tamil')
  })
})
