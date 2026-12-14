import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { env, getProductionConfigWarnings } from '../src/config/env.js'

describe('Milestone 15 - Production Readiness & Configuration Validation', () => {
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
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  it('strips trailing slashes from CORS_ORIGIN entries and validates production warnings', () => {
    for (const origin of env.corsOrigins) {
      assert.equal(origin.endsWith('/'), false)
    }

    const warnings = getProductionConfigWarnings({
      isProduction: true,
      corsOrigins: ['http://localhost:5173'],
      mongodb: { isConfigured: false },
      ai: { provider: 'unconfigured', apiKey: '' },
    })
    assert.equal(warnings.length, 3)

    const cleanWarnings = getProductionConfigWarnings({
      isProduction: true,
      corsOrigins: ['https://interviewiq-ai.vercel.app'],
      mongodb: { isConfigured: true },
      ai: { provider: 'openai', apiKey: 'configured-key' },
    })
    assert.equal(cleanWarnings.length, 0)
  })

  it('validates /api/health, /api/health/database, and /api/health/ai production contracts', async () => {
    const [apiRes, healthRes, dbRes, aiRes] = await Promise.all([
      fetch(`${baseUrl}/api`),
      fetch(`${baseUrl}/api/health`),
      fetch(`${baseUrl}/api/health/database`),
      fetch(`${baseUrl}/api/health/ai`),
    ])

    assert.equal(apiRes.status, 200)
    assert.equal(healthRes.status, 200)
    assert.equal(dbRes.status, 503)
    assert.equal(aiRes.status, 503)

    const aiJson = await aiRes.json()
    assert.equal(aiJson.error.code, 'AI_NOT_CONFIGURED')
    assert.deepEqual(aiJson.data.supportedProviders, ['openai', 'gemini', 'anthropic'])
  })

  it('keeps deployment manifests and .env.example files free of hardcoded secrets', () => {
    const repoRoot = path.resolve('..')
    const safeFiles = [
      path.join(repoRoot, 'backend/.env.example'),
      path.join(repoRoot, 'frontend/.env.example'),
      path.join(repoRoot, 'render.yaml'),
      path.join(repoRoot, 'frontend/vercel.json'),
    ]

    for (const filePath of safeFiles) {
      const content = fs.readFileSync(filePath, 'utf8')
      assert.equal(
        /sk-[a-zA-Z0-9]{15,}|mongodb\+srv:\/\/[^<\s]+:[^@\s]+@/.test(content),
        false,
        `Potential secret found in ${filePath}`
      )
    }
  })
})
