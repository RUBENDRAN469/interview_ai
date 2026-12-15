import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const emptyToUndefined = (val) =>
  typeof val === 'string' && val.trim() === '' ? undefined : val

const envSchema = z.object({
  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(['development', 'test', 'production']).default('development')
  ),
  PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(65535).default(5000)
  ),
  MONGODB_URI: z.string().trim().optional().default(''),
  MONGODB_DB_NAME: z.preprocess(
    emptyToUndefined,
    z.string().trim().optional().default('interviewiq_ai')
  ),
  CORS_ORIGIN: z.preprocess(
    emptyToUndefined,
    z.string().trim().default('http://localhost:5173')
  ),
  RATE_LIMIT_WINDOW_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(900000)
  ),
  RATE_LIMIT_MAX: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(100)
  ),
  AI_PROVIDER: z.preprocess(
    emptyToUndefined,
    z
      .enum(['unconfigured', 'openai', 'gemini', 'anthropic'])
      .default('unconfigured')
  ),
  AI_MODEL: z.string().trim().optional().default(''),
  AI_API_KEY: z.string().trim().optional().default(''),
  AI_TIMEOUT_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(15000)
  ),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error(
    'Invalid environment configuration:',
    parsed.error.flatten().fieldErrors
  )
  process.exit(1)
}

const raw = parsed.data

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === 'production',
  port: raw.PORT,
  mongodb: {
    uri: raw.MONGODB_URI,
    dbName: raw.MONGODB_DB_NAME,
    isConfigured: Boolean(raw.MONGODB_URI),
  },
  corsOrigins: raw.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  rateLimit: {
    windowMs: raw.RATE_LIMIT_WINDOW_MS,
    max: raw.RATE_LIMIT_MAX,
  },
  ai: {
    provider: raw.AI_PROVIDER,
    model: raw.AI_MODEL,
    apiKey: raw.AI_API_KEY,
    timeoutMs: raw.AI_TIMEOUT_MS,
  },
}

export function getProductionConfigWarnings(config = env) {
  const warnings = []
  if (config.isProduction) {
    if (
      config.corsOrigins.length === 0 ||
      config.corsOrigins.some((o) => /localhost|127\.0\.0\.1/i.test(o))
    ) {
      warnings.push(
        'CORS_ORIGIN contains a localhost origin or is empty in production.'
      )
    }
    if (!config.mongodb.isConfigured) {
      warnings.push(
        'MONGODB_URI is unset in production; session data will only persist in memory.'
      )
    }
    if (config.ai.provider === 'unconfigured' || !config.ai.apiKey) {
      warnings.push(
        'AI provider is unconfigured in production; AI endpoints will return 503 AI_NOT_CONFIGURED.'
      )
    }
  }
  return warnings
}
