import { env } from '../../config/env.js'
import { AnthropicProvider } from './providers/anthropicProvider.js'
import { GeminiProvider } from './providers/geminiProvider.js'
import { OpenAIProvider } from './providers/openaiProvider.js'
import { UnconfiguredAIProvider } from './providers/unconfiguredProvider.js'

export function createProviderFromConfig(aiConfig = env.ai) {
  if (!aiConfig || aiConfig.provider === 'unconfigured' || !aiConfig.apiKey) {
    return new UnconfiguredAIProvider()
  }

  const options = {
    model: aiConfig.model,
    apiKey: aiConfig.apiKey,
    timeoutMs: aiConfig.timeoutMs,
  }

  switch (aiConfig.provider) {
    case 'openai':
      return new OpenAIProvider(options)
    case 'gemini':
      return new GeminiProvider(options)
    case 'anthropic':
      return new AnthropicProvider(options)
    default:
      return new UnconfiguredAIProvider()
  }
}

export function createAIService(customProvider = null) {
  let provider = customProvider || createProviderFromConfig()

  return {
    getStatus() {
      return provider.getStatus()
    },

    isConfigured() {
      return provider.isConfigured()
    },

    async generateCompletion(payload) {
      return provider.generateCompletion(payload)
    },

    setProviderForTesting(testProvider) {
      provider = testProvider
    },

    resetProvider() {
      provider = createProviderFromConfig()
    },
  }
}

export const aiService = createAIService()
