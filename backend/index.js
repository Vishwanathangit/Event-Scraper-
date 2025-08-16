const express = require("express");
const app = express();
const dotenv = require("dotenv");
dotenv.config();
const cors = require("cors");
const PORT = process.env.PORT;

const connectDb = require("./config/database.js");
const createEvent = require("./router/eventRoutes");
const { startScheduler } = require("./config/scheduler");
const {connectRedis} = require("./config/redisClient");
const { createRateLimiter } = require("./middleware/rateLimiter.js");

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
    methods: ["PUT", "POST", "GET", "DELETE"],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));



app.get("/", (req, res) => {
  res.json({
    message: "Event Scraper API is running",
    endpoints: {
      "GET /api/events": "Get all events with optional filters",
      "POST /api/events/scrape": "Trigger manual scrape",
      "GET /api/events/:id": "Get specific event details",
    },
  });
});

async function startServer() {
  try {
   
     await startScheduler();
     await connectDb();
    await connectRedis();

    const rateLimiter = createRateLimiter()
    const eventRouter = createEvent(rateLimiter)
    app.use("/api/events", eventRouter);
    app.listen(PORT, () => {
      console.log(`Server Running Successfully on port ${PORT}`);
    });
  } catch (err) {
    console.log(`Error in Running Server - ${err.message}`);
    process.exit(1);
  }
}

startServer();
