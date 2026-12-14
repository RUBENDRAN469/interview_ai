const LANGUAGE_LOCALE_MAP = {
  English: 'en-US',
  Tamil: 'ta-IN',
  Hindi: 'hi-IN',
}

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

function mapRecognitionError(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return {
        fatal: true,
        message:
          'Microphone / speech recognition permission was denied. Allow access or type your answer in the editor below.',
      }
    case 'audio-capture':
      return {
        fatal: true,
        message:
          'No microphone device was detected. You can still type and submit your answer directly.',
      }
    case 'no-speech':
      return {
        fatal: false,
        message:
          'No speech detected during silence. Continue speaking or type directly in the answer editor.',
      }
    case 'network':
      return {
        fatal: true,
        message:
          'Browser speech recognition service is unreachable right now. Use the editable text workspace below.',
      }
    case 'aborted':
      return {
        fatal: false,
        message: null,
      }
    default:
      return {
        fatal: true,
        message:
          'Speech recognition encountered an interruption. You can continue using the text answer workspace.',
      }
  }
}

export const SpeechRecognitionService = {
  isSupported() {
    return Boolean(getSpeechRecognitionConstructor())
  },

  createSession() {
    const RecognitionCtor = getSpeechRecognitionConstructor()
    let recognition = null
    let isRunning = false
    let manualStop = false

    const stop = () => {
      manualStop = true
      isRunning = false
      if (recognition) {
        try {
          recognition.onresult = null
          recognition.onerror = null
          recognition.onend = null
          recognition.stop()
        } catch {
          // Ignore stop failures on teardown
        }
        recognition = null
      }
    }

    const start = ({
      language = 'English',
      onFinalChunk,
      onInterimChange,
      onSilence,
      onError,
      onEnd,
    } = {}) => {
      if (!RecognitionCtor) {
        const msg =
          'Live speech-to-text (Web Speech API) is not supported in this browser. Use the editable text workspace below.'
        onError?.(msg)
        return { ok: false, error: msg }
      }

      stop()
      manualStop = false

      try {
        recognition = new RecognitionCtor()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = LANGUAGE_LOCALE_MAP[language] || 'en-US'

        recognition.onresult = (event) => {
          let finalText = ''
          let interimText = ''

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i]
            const transcript = result[0]?.transcript || ''
            if (result.isFinal) {
              finalText += transcript
            } else {
              interimText += transcript
            }
          }

          if (finalText.trim()) {
            onFinalChunk?.(finalText.trim())
          }
          onInterimChange?.(interimText.trim())
        }

        recognition.onerror = (event) => {
          const mapped = mapRecognitionError(event?.error)
          if (!mapped.message) return

          if (event?.error === 'no-speech') {
            onSilence?.(mapped.message)
          } else {
            onError?.(mapped.message)
          }

          if (mapped.fatal) {
            isRunning = false
          }
        }

        recognition.onend = () => {
          onInterimChange?.('')
          if (!manualStop && isRunning && recognition) {
            // Restart seamlessly if continuous mode ended on a brief pause
            try {
              recognition.start()
              return
            } catch {
              isRunning = false
            }
          }
          isRunning = false
          onEnd?.()
        }

        recognition.start()
        isRunning = true
        return { ok: true, error: null }
      } catch {
        stop()
        const msg =
          'Unable to start speech recognition. Please use the text answer workspace below.'
        onError?.(msg)
        return { ok: false, error: msg }
      }
    }

    return {
      start,
      stop,
      isRunning: () => isRunning,
    }
  },
}
