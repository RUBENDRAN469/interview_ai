import mongoose from 'mongoose'

const interviewRecordSchema = new mongoose.Schema(
  {
    interviewId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    sessionToken: {
      type: String,
      default: null,
    },
    metadata: {
      role: { type: String, required: true, trim: true },
      experience: { type: String, required: true, trim: true },
      interviewType: { type: String, required: true, trim: true },
      difficulty: { type: String, required: true, trim: true },
      durationMinutes: { type: Number, default: 20 },
      language: { type: String, default: 'English' },
      personality: { type: String, default: 'Professional Recruiter' },
    },
    totalQuestions: { type: Number, default: 5 },
    answers: { type: Array, default: [] },
    evaluations: { type: Array, default: [] },
  },
  {
    timestamps: true,
    collection: 'interview_records',
  }
)

interviewRecordSchema.index({ updatedAt: -1 })
interviewRecordSchema.index({
  'metadata.interviewType': 1,
  'metadata.difficulty': 1,
  updatedAt: -1,
})

export const InterviewRecord =
  mongoose.models.InterviewRecord ||
  mongoose.model('InterviewRecord', interviewRecordSchema)
