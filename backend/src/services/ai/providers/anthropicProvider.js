import { ApiError } from '../../../utils/ApiError.js'
import { BaseAIProvider } from '../aiProvider.interface.js'
import { fetchJsonWithTimeout } from './httpClient.js'

export class AnthropicProvider extends BaseAIProvider {
  constructor({ model, apiKey, timeoutMs }) {
    super('anthropic')
    this.model = model || 'claude-3-5-haiku-latest'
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
        ? 'Anthropic provider configured via server environment.'
        : 'Anthropic selected, but AI_API_KEY is missing.',
    }
  }

  async generateCompletion({ systemPrompt, userPrompt, temperature = 0.2 }) {
    const data = await fetchJsonWithTimeout({
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: {
        model: this.model,
        max_tokens: 1500,
        temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      },
      timeoutMs: this.timeoutMs,
      providerName: 'Anthropic',
    })

    const content = data?.content?.find((c) => c.type === 'text')?.text
    if (typeof content !== 'string' || !content.trim()) {
      throw new ApiError(
        502,
        'Anthropic provider returned no completion content.',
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
