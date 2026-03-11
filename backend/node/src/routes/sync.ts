// 同步路由
// 路径: node/src/routes/sync.ts

import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { db } from '../db/postgres.js'
import { redis } from '../db/redis.js'
import { createError } from '../middleware/errorHandler.js'

const router = Router()

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'

// 验证用户认证的中间件
function authenticate(req: Request, res: Response, next: Function) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { message: 'No token provided' }
    })
  }

  try {
    const token = authHeader.replace('Bearer ', '')
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }
    ;(req as any).userId = decoded.userId
    next()
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid token' }
    })
  }
}

// 记录技能使用
router.post('/usage', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { skill_id, prompt_tokens, completion_tokens, duration_ms } = req.body

    if (!skill_id) {
      throw createError('Skill ID is required', 400)
    }

    // 记录使用到数据库
    await db.query(
      `INSERT INTO skill_usage (user_id, skill_id, prompt_tokens, completion_tokens, duration_ms)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, skill_id, prompt_tokens || 0, completion_tokens || 0, duration_ms || 0]
    )

    // 缓存到 Redis 用于实时统计
    const cacheKey = `skill_usage:${userId}:${skill_id}`
    const currentUsage = await redis.get(cacheKey)
    const newCount = currentUsage ? parseInt(currentUsage) + 1 : 1
    await redis.setEx(cacheKey, 86400, newCount.toString()) // 24小时过期

    res.json({
      success: true,
      data: { message: 'Usage recorded' }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 获取使用统计
router.get('/usage/:skillId', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { skillId } = req.params

    const result = await db.query(
      `SELECT
         COUNT(*) as total_uses,
         SUM(prompt_tokens) as total_prompt_tokens,
         SUM(completion_tokens) as total_completion_tokens,
         AVG(duration_ms) as avg_duration_ms
       FROM skill_usage
       WHERE user_id = $1 AND skill_id = $2`,
      [userId, skillId]
    )

    // 从 Redis 获取实时计数
    const cacheKey = `skill_usage:${userId}:${skillId}`
    const realtimeCount = await redis.get(cacheKey)

    res.json({
      success: true,
      data: {
        stats: {
          ...result.rows[0],
          realtime_uses: realtimeCount ? parseInt(realtimeCount) : parseInt(result.rows[0].total_uses || '0')
        }
      }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 同步用户技能状态
router.post('/sync', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { userSkills } = req.body

    if (!Array.isArray(userSkills)) {
      throw createError('userSkills must be an array', 400)
    }

    // 批量upsert用户技能
    for (const us of userSkills) {
      await db.query(
        `INSERT INTO user_skills (user_id, skill_id, status, is_favorite)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, skill_id)
         DO UPDATE SET status = $3, is_favorite = $4`,
        [userId, us.skill_id, us.status || 'active', us.is_favorite || false]
      )
    }

    // 同步到 Redis
    await redis.setEx(`user_skills:${userId}`, 3600, JSON.stringify(userSkills))

    res.json({
      success: true,
      data: { message: 'Sync completed', synced: userSkills.length }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 获取同步数据
router.get('/sync', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId

    // 尝试从 Redis 获取
    const cached = await redis.get(`user_skills:${userId}`)

    if (cached) {
      return res.json({
        success: true,
        data: {
          userSkills: JSON.parse(cached),
          source: 'cache'
        }
      })
    }

    // 从数据库获取
    const result = await db.query(
      `SELECT us.*, s.name, s.name_en
       FROM user_skills us
       JOIN skills s ON us.skill_id = s.id
       WHERE us.user_id = $1`,
      [userId]
    )

    // 缓存到 Redis
    await redis.setEx(`user_skills:${userId}`, 3600, JSON.stringify(result.rows))

    res.json({
      success: true,
      data: {
        userSkills: result.rows,
        source: 'database'
      }
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

export default router
