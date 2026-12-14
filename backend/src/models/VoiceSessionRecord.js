import mongoose from 'mongoose'

const voiceSessionRecordSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    mode: { type: String, default: 'practice' },
    prompt: { type: String, required: true },
    targetDurationSeconds: { type: Number, default: 60 },
    interviewId: { type: String, default: null },
    language: { type: String, default: 'English' },
    thresholds: { type: Object, default: {} },
    status: { type: String, default: 'active' },
    results: { type: Object, default: null },
  },
  {
    timestamps: true,
    collection: 'voice_session_records',
  }
)

voiceSessionRecordSchema.index({ updatedAt: -1 })

export const VoiceSessionRecord =
  mongoose.models.VoiceSessionRecord ||
  mongoose.model('VoiceSessionRecord', voiceSessionRecordSchema)
