import mongoose from 'mongoose'
import { env } from './env.js'

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

let lastConnectionError = null
let listenersAttached = false

function attachConnectionListeners() {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('error', (err) => {
    lastConnectionError = err?.message || 'MongoDB socket error'
    console.error(`[Database] Connection error: ${lastConnectionError}`)
  })

  mongoose.connection.on('disconnected', () => {
    if (env.mongodb.isConfigured && !env.nodeEnv.includes('test')) {
      console.warn('[Database] MongoDB connection lost or closed.')
    }
  })
}

export async function connectDatabase() {
  if (!env.mongodb.isConfigured) {
    lastConnectionError = null
    return {
      connected: false,
      configured: false,
      state: 'disconnected',
      message: 'MONGODB_URI is not configured; running without database connection.',
    }
  }

  if (mongoose.connection.readyState === 1) {
    return {
      connected: true,
      configured: true,
      state: 'connected',
      message: 'MongoDB already connected.',
    }
  }

  attachConnectionListeners()

  try {
    await mongoose.connect(env.mongodb.uri, {
      dbName: env.mongodb.dbName,
      maxPoolSize: env.isProduction ? 10 : 5,
      minPoolSize: env.isProduction ? 2 : 0,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      heartbeatFrequencyMS: 10000,
    })
    lastConnectionError = null
    return {
      connected: true,
      configured: true,
      state: READY_STATES[mongoose.connection.readyState] || 'connected',
      message: 'MongoDB connected successfully.',
    }
  } catch (error) {
    lastConnectionError = error.message
    return {
      connected: false,
      configured: true,
      state: READY_STATES[mongoose.connection.readyState] || 'disconnected',
      message: `MongoDB connection failed: ${error.message}`,
    }
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export async function inspectDatabaseHealth() {
  const readyState = mongoose.connection.readyState
  const state = READY_STATES[readyState] || 'unknown'
  const configured = env.mongodb.isConfigured

  if (!configured) {
    return {
      configured: false,
      connected: false,
      readyState,
      state,
      pingOk: false,
      databaseName: env.mongodb.dbName,
      message: 'MONGODB_URI is not set in environment variables.',
    }
  }

  if (readyState !== 1 || !mongoose.connection.db) {
    return {
      configured: true,
      connected: false,
      readyState,
      state,
      pingOk: false,
      databaseName: mongoose.connection.name || env.mongodb.dbName,
      message:
        lastConnectionError ||
        'Database client is not currently connected to MongoDB.',
    }
  }

  try {
    const startedAt = Date.now()
    await mongoose.connection.db.admin().ping()
    const pingLatencyMs = Date.now() - startedAt

    return {
      configured: true,
      connected: true,
      readyState,
      state,
      pingOk: true,
      pingLatencyMs,
      databaseName: mongoose.connection.name,
      host: mongoose.connection.host,
      message: 'MongoDB connection is healthy and responsive.',
    }
  } catch (error) {
    return {
      configured: true,
      connected: false,
      readyState,
      state,
      pingOk: false,
      databaseName: mongoose.connection.name || env.mongodb.dbName,
      message: `Database ping failed: ${error.message}`,
    }
  }
}
