import mongoose from 'mongoose'

const systemHeartbeatSchema = new mongoose.Schema(
  {
    service: {
      type: String,
      required: true,
      trim: true,
      default: 'interviewiq-ai-backend',
    },
    status: {
      type: String,
      enum: ['healthy', 'degraded', 'down'],
      required: true,
      default: 'healthy',
    },
    environment: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'system_heartbeats',
  }
)

systemHeartbeatSchema.index({ createdAt: -1 })

export const SystemHeartbeat =
  mongoose.models.SystemHeartbeat ||
  mongoose.model('SystemHeartbeat', systemHeartbeatSchema)
