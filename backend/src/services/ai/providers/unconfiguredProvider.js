import {
  AINotConfiguredError,
  BaseAIProvider,
} from '../aiProvider.interface.js'

export class UnconfiguredAIProvider extends BaseAIProvider {
  constructor() {
    super('unconfigured')
  }

  isConfigured() {
    return false
  }

  getStatus() {
    return {
      ...super.getStatus(),
      model: null,
      message:
        'AI adapter is isolated and standing by. Configure AI_PROVIDER and AI_API_KEY in backend/.env to enable live AI.',
    }
  }

  async generateCompletion() {
    throw new AINotConfiguredError(
      'No AI provider API key is configured on the backend server. Configure AI_PROVIDER and AI_API_KEY in backend/.env.'
    )
  }
}
