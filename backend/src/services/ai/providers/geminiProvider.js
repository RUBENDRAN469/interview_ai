import { ApiError } from '../../../utils/ApiError.js'
import { BaseAIProvider } from '../aiProvider.interface.js'
import { fetchJsonWithTimeout } from './httpClient.js'

export class GeminiProvider extends BaseAIProvider {
  constructor({ model, apiKey, timeoutMs }) {
    super('gemini')
    this.model = model || 'gemini-2.5-flash'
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
        ? 'Gemini provider configured via server environment.'
        : 'Gemini selected, but AI_API_KEY is missing.',
    }
  }

  async generateCompletion({ systemPrompt, userPrompt, temperature = 0.2 }) {
    const encodedModel = encodeURIComponent(this.model)
    const data = await fetchJsonWithTimeout({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`,
      headers: {
        'x-goog-api-key': this.apiKey,
      },
      body: {
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json',
        },
      },
      timeoutMs: this.timeoutMs,
      providerName: 'Gemini',
    })

    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (typeof content !== 'string' || !content.trim()) {
      throw new ApiError(
        502,
        'Gemini provider returned no completion content.',
        'AI_MALFORMED_RESPONSE'
      )
    }

    return {
      provider: this.name,
      model: this.model,
      rawText: content,
    }
  }
}
