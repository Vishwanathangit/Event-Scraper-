const rateLimitRedis = require('rate-limit-redis')
const expressRateLimit = require('express-rate-limit')
const { redisClient } = require('../config/redisClient')

const createRateLimiter = () => expressRateLimit.rateLimit({
    store: new rateLimitRedis.RedisStore({sendCommand: (...args) => redisClient.sendCommand(args)}),
    windowMs: 3 * 60 * 1000,
    max: 2,
    standardHeaders: true,
    legacyHeaders: false,
    handler: async (req, res) =>{
        const ip = req.ip;
        const retryKey = `backoff:${ip}`
        
        const currentRetry = await redisClient.get(retryKey)
        const retryCount = currentRetry ? parseInt(currentRetry) : 0

        const delaySec = (retryCount + 1) * 60
        await redisClient.set(retryKey, retryCount + 1, { EX: delaySec })

        res.set('Retry-After', delaySec.toString())
        return res.status(429).json({success: false, error: `Too many requests. Retry after ${delaySec} seconds.`})
    }
})

module.exports = { createRateLimiter }