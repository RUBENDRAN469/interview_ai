import { ApiError } from '../../utils/ApiError.js'

export class AINotConfiguredError extends ApiError {
  constructor(message = 'AI provider is not configured for this environment.') {
    super(503, message, 'AI_NOT_CONFIGURED')
  }
}

export class BaseAIProvider {
  constructor(name) {
    this.name = name
  }

  isConfigured() {
    return false
  }

  getStatus() {
    return {
      provider: this.name,
      configured: this.isConfigured(),
      isolated: true,
    }
  }

  async generateCompletion(_payload) {
    throw new AINotConfiguredError()
  }
}
