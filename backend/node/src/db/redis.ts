// Redis 连接配置
// 路径: node/src/db/redis.ts

import { createClient } from 'redis'

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
})

redisClient.on('error', (err) => console.error('Redis Client Error:', err))
redisClient.on('connect', () => console.log('Redis Client Connected'))

export async function initRedis() {
  await redisClient.connect()
  return redisClient
}

export const redis = redisClient

export default redis
