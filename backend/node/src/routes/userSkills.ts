// 用户技能路由
// 路径: node/src/routes/userSkills.ts

import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { db } from '../db/postgres.js'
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

// 获取用户已安装的技能
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { status, favorite } = req.query

    let query = `
      SELECT us.*, s.name, s.name_en, s.description, s.category, s.requires_auth, s.version, s.author, s.rating, s.icon
      FROM user_skills us
      JOIN skills s ON us.skill_id = s.id
      WHERE us.user_id = $1
    `
    const params: any[] = [userId]
    let paramIndex = 2

    // 状态过滤
    if (status) {
      query += ` AND us.status = $${paramIndex}`
      params.push(status)
      paramIndex++
    }

    // 收藏过滤
    if (favorite === 'true') {
      query += ' AND us.is_favorite = true'
    }

    query += ' ORDER BY us.installed_at DESC'

    const result = await db.query(query, params)

    res.json({
      success: true,
      data: {
        userSkills: result.rows,
        total: result.rows.length
      }
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 安装/更新技能
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { skill_id, status, is_favorite } = req.body

    if (!skill_id) {
      throw createError('Skill ID is required', 400)
    }

    // 检查技能是否存在
    const skillCheck = await db.query(
      'SELECT id FROM skills WHERE id = $1',
      [skill_id]
    )

    if (skillCheck.rows.length === 0) {
      throw createError('Skill not found', 404)
    }

    const result = await db.query(
      `INSERT INTO user_skills (user_id, skill_id, status, is_favorite)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, skill_id)
       DO UPDATE SET status = COALESCE($3, user_skills.status),
                     is_favorite = COALESCE($4, user_skills.is_favorite),
                     installed_at = NOW()
       RETURNING *`,
      [userId, skill_id, status || 'active', is_favorite || false]
    )

    // 更新技能下载量
    await db.query(
      'UPDATE skills SET downloads = downloads + 1 WHERE id = $1',
      [skill_id]
    )

    res.status(201).json({
      success: true,
      data: { userSkill: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 更新用户技能状态
router.put('/:skillId', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { skillId } = req.params
    const { status, is_favorite, memory_usage } = req.body

    const result = await db.query(
      `UPDATE user_skills
       SET status = COALESCE($1, status),
           is_favorite = COALESCE($2, is_favorite),
           memory_usage = COALESCE($3, memory_usage)
       WHERE user_id = $4 AND skill_id = $5
       RETURNING *`,
      [status, is_favorite, memory_usage, userId, skillId]
    )

    if (result.rows.length === 0) {
      throw createError('User skill not found', 404)
    }

    res.json({
      success: true,
      data: { userSkill: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 卸载技能
router.delete('/:skillId', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { skillId } = req.params

    const result = await db.query(
      'DELETE FROM user_skills WHERE user_id = $1 AND skill_id = $2 RETURNING id',
      [userId, skillId]
    )

    if (result.rows.length === 0) {
      throw createError('User skill not found', 404)
    }

    res.json({
      success: true,
      data: { message: 'Skill uninstalled successfully' }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 切换收藏状态
router.post('/:skillId/favorite', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { skillId } = req.params
    const { is_favorite } = req.body

    const result = await db.query(
      `UPDATE user_skills
       SET is_favorite = $1
       WHERE user_id = $2 AND skill_id = $3
       RETURNING *`,
      [is_favorite, userId, skillId]
    )

    if (result.rows.length === 0) {
      throw createError('User skill not found', 404)
    }

    res.json({
      success: true,
      data: { userSkill: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

export default router
