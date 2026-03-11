// 认证路由
// 路径: node/src/routes/auth.ts

import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../db/postgres.js'
import { createError } from '../middleware/errorHandler.js'

const router = Router()

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

// 注册
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body

    if (!email || !password) {
      throw createError('Email and password are required', 400)
    }

    // 检查用户是否已存在
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    )

    if (existingUser.rows.length > 0) {
      throw createError('User already exists', 400)
    }

    // 加密密码
    const passwordHash = await bcrypt.hash(password, 10)

    // 创建用户
    const result = await db.query(
      `INSERT INTO users (email, password_hash, name, plan)
       VALUES ($1, $2, $3, 'free')
       RETURNING id, email, name, plan, created_at`,
      [email, passwordHash, name || email.split('@')[0]]
    )

    const user = result.rows[0]

    // 生成 JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          plan: user.plan
        },
        token
      }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 登录
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      throw createError('Email and password are required', 400)
    }

    // 查找用户
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    )

    if (result.rows.length === 0) {
      throw createError('Invalid credentials', 401)
    }

    const user = result.rows[0]

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password_hash)

    if (!isValid) {
      throw createError('Invalid credentials', 401)
    }

    // 生成 JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar_url: user.avatar_url,
          plan: user.plan
        },
        token
      }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 获取当前用户
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError('No token provided', 401)
    }

    const token = authHeader.replace('Bearer ', '')
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }

    const result = await db.query(
      'SELECT id, email, name, avatar_url, plan, created_at FROM users WHERE id = $1',
      [decoded.userId]
    )

    if (result.rows.length === 0) {
      throw createError('User not found', 404)
    }

    res.json({
      success: true,
      data: { user: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 更新用户信息
router.put('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError('No token provided', 401)
    }

    const token = authHeader.replace('Bearer ', '')
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }

    const { name, avatar_url, plan } = req.body

    const result = await db.query(
      `UPDATE users
       SET name = COALESCE($1, name),
           avatar_url = COALESCE($2, avatar_url),
           plan = COALESCE($3, plan),
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, email, name, avatar_url, plan`,
      [name, avatar_url, plan, decoded.userId]
    )

    res.json({
      success: true,
      data: { user: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

export default router
