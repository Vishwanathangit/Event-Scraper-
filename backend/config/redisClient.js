const redis = require('redis')

const redisClient = redis.createClient({
    socket: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT)
    }
})

redisClient.on('error', (err) =>{
    console.log(`Redis Client Error - ${err.mesaage}`)
})

async function connectRedis(){
    try{
        await redisClient.connect()
        console.log(`Redis Connected`)
    }
    catch(err){
        console.log(`Error in Redis - ${err.mesaage}`)
        process.exit(1)
    }
}

module.exports = { connectRedis, redisClient }