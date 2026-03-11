// 技能路由
// 路径: node/src/routes/skills.ts

import { Router, Request, Response } from 'express'
import { db } from '../db/postgres.js'
import { createError } from '../middleware/errorHandler.js'

const router = Router()

// 获取所有技能
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, search, sort } = req.query

    let query = 'SELECT * FROM skills WHERE 1=1'
    const params: any[] = []
    let paramIndex = 1

    // 分类过滤
    if (category && category !== 'all') {
      query += ` AND category = $${paramIndex}`
      params.push(category)
      paramIndex++
    }

    // 搜索过滤
    if (search) {
      query += ` AND (name ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`
      params.push(`%${search}%`)
      paramIndex++
    }

    // 排序
    switch (sort) {
      case 'rating':
        query += ' ORDER BY rating DESC'
        break
      case 'downloads':
        query += ' ORDER BY downloads DESC'
        break
      case 'name':
        query += ' ORDER BY name ASC'
        break
      default:
        query += ' ORDER BY created_at DESC'
    }

    const result = await db.query(query, params)

    res.json({
      success: true,
      data: {
        skills: result.rows,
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

// 获取单个技能详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const result = await db.query(
      'SELECT * FROM skills WHERE id = $1',
      [id]
    )

    if (result.rows.length === 0) {
      throw createError('Skill not found', 404)
    }

    res.json({
      success: true,
      data: { skill: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 创建技能（仅管理员）
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, name_en, description, category, requires_auth, version, author, icon } = req.body

    if (!name || !name_en || !category) {
      throw createError('Name, name_en, and category are required', 400)
    }

    const result = await db.query(
      `INSERT INTO skills (name, name_en, description, category, requires_auth, version, author, icon)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, name_en, description, category, requires_auth || false, version || '1.0.0', author, icon]
    )

    res.status(201).json({
      success: true,
      data: { skill: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 更新技能
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { name, name_en, description, category, requires_auth, version, rating, downloads, icon } = req.body

    const result = await db.query(
      `UPDATE skills
       SET name = COALESCE($1, name),
           name_en = COALESCE($2, name_en),
           description = COALESCE($3, description),
           category = COALESCE($4, category),
           requires_auth = COALESCE($5, requires_auth),
           version = COALESCE($6, version),
           rating = COALESCE($7, rating),
           downloads = COALESCE($8, downloads),
           icon = COALESCE($9, icon)
       WHERE id = $10
       RETURNING *`,
      [name, name_en, description, category, requires_auth, version, rating, downloads, icon, id]
    )

    if (result.rows.length === 0) {
      throw createError('Skill not found', 404)
    }

    res.json({
      success: true,
      data: { skill: result.rows[0] }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

// 删除技能
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const result = await db.query(
      'DELETE FROM skills WHERE id = $1 RETURNING id',
      [id]
    )

    if (result.rows.length === 0) {
      throw createError('Skill not found', 404)
    }

    res.json({
      success: true,
      data: { message: 'Skill deleted successfully' }
    })
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: { message: error.message }
    })
  }
})

export default router
