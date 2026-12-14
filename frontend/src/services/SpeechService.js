const LANGUAGE_LOCALE_PREFIXES = {
  English: 'en',
  Tamil: 'ta',
  Hindi: 'hi',
}

export const SpeechService = {
  isSupported() {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    )
  },

  getVoices() {
    if (!this.isSupported()) return []
    try {
      return window.speechSynthesis.getVoices() || []
    } catch {
      return []
    }
  },

  subscribeVoicesChanged(callback) {
    if (!this.isSupported() || typeof callback !== 'function') {
      return () => {}
    }

    const handleChange = () => {
      callback(this.getVoices())
    }

    window.speechSynthesis.addEventListener?.('voiceschanged', handleChange)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleChange)
    }
  },

  selectPreferredVoice(voices, language = 'English', preferredVoiceUri = '') {
    if (!Array.isArray(voices) || voices.length === 0) return null

    if (preferredVoiceUri) {
      const exact = voices.find((v) => v.voiceURI === preferredVoiceUri)
      if (exact) return exact
    }

    const prefix = LANGUAGE_LOCALE_PREFIXES[language] || 'en'
    const langMatch = voices.find((v) =>
      v.lang?.toLowerCase().startsWith(prefix)
    )
    return langMatch || voices[0] || null
  },

  isSpeaking() {
    if (!this.isSupported()) return false
    try {
      return Boolean(window.speechSynthesis.speaking)
    } catch {
      return false
    }
  },

  isPaused() {
    if (!this.isSupported()) return false
    try {
      return Boolean(window.speechSynthesis.paused)
    } catch {
      return false
    }
  },

  pause() {
    if (!this.isSupported()) return false
    try {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause()
        return true
      }
      return false
    } catch {
      return false
    }
  },

  resume() {
    if (!this.isSupported()) return false
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume()
        return true
      }
      return false
    } catch {
      return false
    }
  },

  stop() {
    if (!this.isSupported()) return
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore synthesis cancel failures on browser teardown
    }
  },

  speak(
    text,
    {
      voiceUri = '',
      language = 'English',
      muted = false,
      rate = 1,
      pitch = 1,
      onStart,
      onPause,
      onResume,
      onEnd,
      onError,
    } = {}
  ) {
    if (!text?.trim()) {
      onError?.('No question text available to speak.')
      return false
    }

    if (muted) {
      onError?.('Audio output is currently muted. Unmute to hear speech.')
      return false
    }

    if (!this.isSupported()) {
      onError?.(
        'Text-to-speech (SpeechSynthesis) is not supported in this browser.'
      )
      return false
    }

    try {
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      const voices = this.getVoices()
      const selectedVoice = this.selectPreferredVoice(
        voices,
        language,
        voiceUri
      )

      if (selectedVoice) {
        utterance.voice = selectedVoice
        utterance.lang = selectedVoice.lang
      } else {
        utterance.lang = LANGUAGE_LOCALE_PREFIXES[language] || 'en-US'
      }

      utterance.rate = rate
      utterance.pitch = pitch

      utterance.onstart = () => {
        onStart?.()
      }

      utterance.onpause = () => {
        onPause?.()
      }

      utterance.onresume = () => {
        onResume?.()
      }

      utterance.onend = () => {
        onEnd?.()
      }

      utterance.onerror = (event) => {
        if (event?.error === 'canceled' || event?.error === 'interrupted') {
          onEnd?.()
          return
        }
        onError?.(
          event?.error
            ? `Speech playback error: ${event.error}`
            : 'Unable to play speech in this browser.'
        )
      }

      window.speechSynthesis.speak(utterance)
      return true
    } catch {
      onError?.('Failed to initialize browser text-to-speech.')
      return false
    }
  },
}
