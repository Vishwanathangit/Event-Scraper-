const Event = require("../models/eventModel");
const { scrapeMeetup } = require("../scraper/meetupScraper");
const { scrapeAllEvents } = require("../scraper/allEventsPuppeteer");

const getAllEvents = async (req, res) => {
  try {
    const { location, tags, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (location) {
      query.location = { $regex: location, $options: "i" };
    }

    if (tags) {
      query.tags = {
        $in: tags.split(",").map((tag) => new RegExp(tag.trim(), "i")),
      };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { host: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const events = await Event.find(query)
      .sort({ scrapedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Event.countDocuments(query);

    res.json({
      success: true,
      data: events,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalEvents: total,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching events",
      error: error.message,
    });
  }
};

const getEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.json({
      success: true,
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching event",
      error: error.message,
    });
  }
};

const manualScrape = async (req, res) => {
  try {
    console.log("Manual scrape triggered");

    const meetupEvents = await scrapeMeetup();
    const allEvents = await scrapeAllEvents();

    const all = [...meetupEvents, ...allEvents];

    res.json({
      success: true,
      message: "Manual scrape completed successfully",
      data: {
        scrapedCount: all.length,
        events: all,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error during manual scrape",
      error: error.message,
    });
  }
};

module.exports = {
  getAllEvents,
  getEventById,
  manualScrape,
};
