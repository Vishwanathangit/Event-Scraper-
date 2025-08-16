const cron = require("node-cron");
const { scrapeMeetup } = require("../scraper/meetupScraper");
const { scrapeAllEvents } = require("../scraper/allEventsPuppeteer");

const startScheduler = () => {
  cron.schedule("*/10 * * * *", async () => {
    console.log("Scheduled scraping started at:", new Date().toISOString());

    try {
      await scrapeMeetup();
      await scrapeAllEvents();
      console.log("Scheduled scraping completed successfully");
    } catch (error) {
      console.error("Scheduled scraping failed:", error.message);
    }
  });

  console.log("Event scraper scheduler started - every 10 minutes");
};

module.exports = { startScheduler };
