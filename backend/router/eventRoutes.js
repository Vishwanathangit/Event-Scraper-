const express = require("express");
const router = express.Router();
const {
  getAllEvents,
  getEventById,
  manualScrape,
} = require("../controller/eventController");


const createEvent = (rateLimiter) => {
  router.get("/", getAllEvents);
  router.post("/scrape", rateLimiter, manualScrape);
  router.get("/:id", getEventById);
  return router
}


module.exports = createEvent;
