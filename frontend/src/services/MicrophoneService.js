const BAR_COUNT = 16

function mapMicrophoneError(error) {
  const name = error?.name || ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Microphone permission was denied. Please allow microphone access in your browser settings to visualize live audio.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone input device was found on this system.'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Microphone is currently in use by another application.'
  }
  return error?.message || 'Unable to access the microphone.'
}

export const MicrophoneService = {
  isSupported() {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof window !== 'undefined' &&
      Boolean(window.AudioContext || window.webkitAudioContext)
    )
  },

  createSession() {
    let mediaStream = null
    let audioContext = null
    let sourceNode = null
    let analyserNode = null
    let animationFrameId = null
    let active = false

    const stop = async () => {
      active = false

      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }

      if (sourceNode) {
        try {
          sourceNode.disconnect()
        } catch {
          // Ignore disconnect errors during cleanup
        }
        sourceNode = null
      }

      if (analyserNode) {
        try {
          analyserNode.disconnect()
        } catch {
          // Ignore disconnect errors during cleanup
        }
        analyserNode = null
      }

      if (mediaStream) {
        for (const track of mediaStream.getTracks()) {
          try {
            track.stop()
          } catch {
            // Ignore track stop errors
          }
        }
        mediaStream = null
      }

      if (audioContext && audioContext.state !== 'closed') {
        try {
          await audioContext.close()
        } catch {
          // Ignore close errors during teardown
        }
        audioContext = null
      }
    }

    const start = async ({ onAudioFrame, onError } = {}) => {
      if (!MicrophoneService.isSupported()) {
        const message =
          'Web Audio API or microphone access is unavailable in this browser/context.'
        onError?.(message)
        return { ok: false, error: message }
      }

      await stop()

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
          video: false,
        })

        const AudioCtx = window.AudioContext || window.webkitAudioContext
        audioContext = new AudioCtx()
        if (audioContext.state === 'suspended') {
          await audioContext.resume()
        }

        analyserNode = audioContext.createAnalyser()
        analyserNode.fftSize = 128
        analyserNode.smoothingTimeConstant = 0.78

        sourceNode = audioContext.createMediaStreamSource(mediaStream)
        sourceNode.connect(analyserNode)

        const frequencyData = new Uint8Array(analyserNode.frequencyBinCount)
        active = true

        const sampleLoop = () => {
          if (!active || !analyserNode) return

          analyserNode.getByteFrequencyData(frequencyData)

          let total = 0
          for (let i = 0; i < frequencyData.length; i += 1) {
            total += frequencyData[i]
          }
          const normalizedVolume = Math.min(
            1,
            total / (frequencyData.length * 160)
          )

          const step = Math.max(
            1,
            Math.floor(frequencyData.length / BAR_COUNT)
          )
          const bars = Array.from({ length: BAR_COUNT }, (_, idx) => {
            const val = frequencyData[Math.min(idx * step, frequencyData.length - 1)] || 0
            return Math.min(1, Math.max(0.08, val / 210))
          })

          onAudioFrame?.({
            volume: normalizedVolume,
            bars,
          })

          animationFrameId = requestAnimationFrame(sampleLoop)
        }

        animationFrameId = requestAnimationFrame(sampleLoop)
        return { ok: true, error: null }
      } catch (error) {
        await stop()
        const message = mapMicrophoneError(error)
        onError?.(message)
        return { ok: false, error: message }
      }
    }

    return {
      start,
      stop,
      isActive: () => active,
    }
  },
}
