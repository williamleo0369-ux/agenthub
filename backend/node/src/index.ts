// AgentHub Node.js Backend - Main Entry Point
// 路径: node/src/index.ts

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { createServer } from 'http'
import { Server } from 'socket.io'
import dotenv from 'dotenv'

import authRoutes from './routes/auth.js'
import skillsRoutes from './routes/skills.js'
import userSkillsRoutes from './routes/userSkills.js'
import apiKeysRoutes from './routes/apiKeys.js'
import syncRoutes from './routes/sync.js'
import { errorHandler } from './middleware/errorHandler.js'
import { requestLogger } from './middleware/requestLogger.js'
import { initDatabase } from './db/postgres.js'
import { initRedis } from './db/redis.js'

dotenv.config()

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
})

// Middleware
app.use(helmet({
  contentSecurityPolicy: false
}))
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(requestLogger)

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/skills', skillsRoutes)
app.use('/api/user-skills', userSkillsRoutes)
app.use('/api/keys', apiKeysRoutes)
app.use('/api/sync', syncRoutes)

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// WebSocket for real-time sync
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('join-room', (userId: string) => {
    socket.join(`user:${userId}`)
    console.log(`User ${userId} joined room`)
  })

  socket.on('skill-update', (data) => {
    io.to(`user:${data.userId}`).emit('skill-update', data)
  })

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

// Error handling
app.use(errorHandler)

// Start server
const PORT = process.env.PORT || 3001

async function start() {
  try {
    // Initialize database
    await initDatabase()
    console.log('✅ Database connected')

    // Initialize Redis
    await initRedis()
    console.log('✅ Redis connected')

    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`)
      console.log(`📡 WebSocket ready`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()

export { io }
