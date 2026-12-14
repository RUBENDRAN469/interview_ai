import { ApiError } from '../../../utils/ApiError.js'
import { BaseAIProvider } from '../aiProvider.interface.js'
import { fetchJsonWithTimeout } from './httpClient.js'

export class OpenAIProvider extends BaseAIProvider {
  constructor({ model, apiKey, timeoutMs }) {
    super('openai')
    this.model = model || 'gpt-4o-mini'
    this.apiKey = apiKey
    this.timeoutMs = timeoutMs
  }

  isConfigured() {
    return Boolean(this.apiKey)
  }

  getStatus() {
    return {
      ...super.getStatus(),
      model: this.model,
      timeoutMs: this.timeoutMs,
      milestoneReady: 'Milestone 6',
      message: this.isConfigured()
        ? 'OpenAI provider configured via server environment.'
        : 'OpenAI selected, but AI_API_KEY is missing.',
    }
  }

  async generateCompletion({ systemPrompt, userPrompt, temperature = 0.2 }) {
    const data = await fetchJsonWithTimeout({
      url: 'https://api.openai.com/v1/chat/completions',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: {
        model: this.model,
        temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      },
      timeoutMs: this.timeoutMs,
      providerName: 'OpenAI',
    })

    const content = data?.choices?.[0]?.message?.content
    if (typeof content !== 'string' || !content.trim()) {
      throw new ApiError(
        502,
        'OpenAI provider returned no completion content.',
        'AI_MALFORMED_RESPONSE'
      )
    }

    return {
      provider: this.name,
      model: data?.model || this.model,
      rawText: content,
    }
  }
}
