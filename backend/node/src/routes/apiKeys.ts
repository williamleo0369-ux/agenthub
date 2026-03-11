// API Keys 路由
// 路径: node/src/routes/apiKeys.ts

import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { db } from '../db/postgres.js'
import { createError } from '../middleware/errorHandler.js'

const router = Router()

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'

// 加密函数
function encrypt(text: string): string {
  const key = crypto.scryptSync(ENCRYPTION_KEY.slice(0, 32), 'salt', 32)
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return iv.toString('hex') + ':' + encrypted
}

// 解密函数
function decrypt(encrypted: string): string {
  const [ivHex, encryptedText] = encrypted.split(':')
  const iv = Buffer.from(ivHex, 'hex')
  const key = crypto.scryptSync(ENCRYPTION_KEY.slice(0, 32), 'salt', 32)
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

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

// 保存 API Key
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { api_key, service } = req.body

    if (!api_key || !service) {
      throw createError('API key and service are required', 400)
    }

    // 加密 API Key
    const encryptedKey = encrypt(api_key)

    const result = await db.query(
      `INSERT INTO api_keys (user_id, encrypted_key, service)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, service)
       DO UPDATE SET encrypted_key = $2, created_at = NOW()
       RETURNING *`,
      [userId, encryptedKey, service]
    )

    res.status(201).json({
      success: true,
      data: { service: result.rows[0].service }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 获取 API Key 列表
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId

    const result = await db.query(
      'SELECT service, created_at FROM api_keys WHERE user_id = $1',
      [userId]
    )

    res.json({
      success: true,
      data: { keys: result.rows }
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 获取特定服务的 API Key（解密后）
router.get('/:service', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { service } = req.params

    const result = await db.query(
      'SELECT encrypted_key, service FROM api_keys WHERE user_id = $1 AND service = $2',
      [userId, service]
    )

    if (result.rows.length === 0) {
      throw createError('API key not found', 404)
    }

    // 解密并返回（仅在需要时）
    const decryptedKey = decrypt(result.rows[0].encrypted_key)

    res.json({
      success: true,
      data: {
        service: result.rows[0].service,
        api_key: decryptedKey
      }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 删除 API Key
router.delete('/:service', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { service } = req.params

    const result = await db.query(
      'DELETE FROM api_keys WHERE user_id = $1 AND service = $2 RETURNING id',
      [userId, service]
    )

    if (result.rows.length === 0) {
      throw createError('API key not found', 404)
    }

    res.json({
      success: true,
      data: { message: 'API key deleted successfully' }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

export default router
