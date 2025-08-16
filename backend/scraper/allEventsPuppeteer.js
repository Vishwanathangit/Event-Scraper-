const puppeteer = require("puppeteer");
const fs = require("fs");
const Event = require("../models/eventModel");

const scrapeAllEvents = async () => {
  let browser = null;
  let page = null;

  try {
    console.log("Starting AllEvents Puppeteer scraper...");

    browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
        "--disable-web-security",
        "--disable-features=VizDisplayCompositor",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--no-first-run",
        "--no-zygote",
        "--single-process",
      ],
    });

    page = await browser.newPage();

    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, "webdriver", {
        get: () => false,
      });

      delete navigator.__proto__.webdriver;

      window.chrome = {
        runtime: {},
      };

      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) =>
        parameters.name === "notifications"
          ? Promise.resolve({ state: Notification.permission })
          : originalQuery(parameters);

      Object.defineProperty(navigator, "plugins", {
        get: () => [1, 2, 3, 4, 5],
      });
    });

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );

    await page.setViewport({ width: 1920, height: 1080 });

    console.log("Navigating to AllEvents...");

    await page.goto("https://allevents.in/online/all", {
      waitUntil: "networkidle0",
      timeout: 60000,
    });

    console.log("Waiting for page to render fully...");

    await new Promise((resolve) => setTimeout(resolve, 10000));

    const title = await page.title();
    console.log("Page title:", title);

    const bodyText = await page.evaluate(() => document.body.textContent);
    if (
      bodyText.includes("Access denied") ||
      bodyText.includes("blocked") ||
      bodyText.includes("captcha")
    ) {
      console.log("Detected access restriction or captcha");
      throw new Error("Access denied or captcha detected");
    }

    const html = await page.content();
    fs.writeFileSync("allevents_debug.html", html);
    await page.screenshot({ path: "allevents_debug.png", fullPage: true });
    console.log("Saved debug screenshot and HTML");

    let events = [];

    try {
      console.log("Strategy 1: Looking for AllEvents specific selectors...");

      await page.waitForSelector("body", { timeout: 10000 });

      const allEventsSelectors = [
        'div[class*="event-item"]',
        'div[class*="event-card"]',
        'div[class*="event-listing"]',
        'div[class*="event-box"]',
        "div[data-event-id]",
        'article[class*="event"]',
        ".event-container",
        ".event-details",
        '[class*="event-wrapper"]',
      ];

      for (const selector of allEventsSelectors) {
        try {
          const elements = await page.$$(selector);
          if (elements.length > 0) {
            console.log(
              `Found ${elements.length} elements with selector: ${selector}`
            );

            events = await page.evaluate((sel) => {
              const cards = document.querySelectorAll(sel);
              const extractedEvents = [];

              cards.forEach((card) => {
                try {
                  const nameEl = card.querySelector(
                    'h1, h2, h3, h4, h5, h6, [class*="title"], [class*="name"], [class*="event-name"]'
                  );
                  const linkEl =
                    card.querySelector("a[href]") || card.closest("a[href]");
                  const dateEl = card.querySelector(
                    '[class*="date"], [class*="time"], time, [class*="when"], [class*="schedule"]'
                  );
                  const hostEl = card.querySelector(
                    '[class*="host"], [class*="organizer"], [class*="by"], [class*="author"]'
                  );
                  const tagsEl = card.querySelectorAll(
                    '[class*="tag"], [class*="category"], [class*="label"]'
                  );

                  const name = nameEl ? nameEl.textContent.trim() : "";
                  const link = linkEl ? linkEl.href : "";
                  const date = dateEl ? dateEl.textContent.trim() : "TBD";
                  const host = hostEl
                    ? hostEl.textContent.trim()
                    : "AllEvents Organizer";

                  let location = "Online";

                  const locationSelectors = [
                    '[class*="location"]',
                    '[class*="venue"]',
                    '[class*="where"]',
                    '[class*="address"]',
                    '[class*="city"]',
                    '[class*="place"]',
                    '[class*="locality"]',
                    '[class*="region"]',
                    'span[title*="location"]',
                    'div[title*="location"]',
                    "[data-location]",
                    'i[class*="location"] + span',
                    'i[class*="map"] + span',
                    'i[class*="place"] + span',
                  ];

                  for (const selector of locationSelectors) {
                    const locationEl = card.querySelector(selector);
                    if (locationEl && locationEl.textContent.trim()) {
                      location = locationEl.textContent.trim();
                      break;
                    }
                  }

                  if (location === "Online") {
                    const cardText = card.textContent;

                    const locationPatterns = [
                      /(?:at|in|@)\s+([^,\n]{3,50})/i,
                      /(?:venue|location):\s*([^,\n]{3,50})/i,
                      /(?:address|place):\s*([^,\n]{3,50})/i,
                      /([A-Z][a-z]+ [A-Z][a-z]+(?:, [A-Z][a-z]+)*)/g,
                      /([A-Z][a-z]+ \d{5})/g,
                      /([A-Z][a-z]+ [A-Z]{2})/g,
                    ];

                    for (const pattern of locationPatterns) {
                      const match = cardText.match(pattern);
                      if (match && match[1] && match[1].length > 3) {
                        location = match[1].trim();
                        break;
                      }
                    }

                    const onlineKeywords = [
                      "online",
                      "virtual",
                      "webinar",
                      "zoom",
                      "remote",
                      "digital",
                    ];
                    const hasOnlineKeyword = onlineKeywords.some((keyword) =>
                      cardText.toLowerCase().includes(keyword)
                    );

                    if (hasOnlineKeyword) {
                      location = "Online";
                    }
                  }

                  location = location.replace(/^(at|in|@)\s+/i, "").trim();
                  if (location.length > 100) {
                    location = location.substring(0, 100) + "...";
                  }

                  const tags = ["AllEvents"];
                  if (tagsEl.length > 0) {
                    tagsEl.forEach((tag) => {
                      const tagText = tag.textContent.trim();
                      if (tagText && tagText.length < 50) {
                        tags.push(tagText);
                      }
                    });
                  }

                  if (name && name.length > 3 && link) {
                    extractedEvents.push({
                      name,
                      host,
                      date,
                      time: "TBD",
                      location,
                      tags: [...new Set(tags)],
                      link,
                      source: "AllEvents",
                    });
                  }
                } catch (err) {
                  console.error("Error extracting event:", err);
                }
              });

              return extractedEvents;
            }, selector);

            if (events.length > 0) break;
          }
        } catch (err) {
          console.log(`Selector ${selector} failed:`, err.message);
        }
      }

      console.log(`Strategy 1 found: ${events.length} events`);
    } catch (err) {
      console.log("Strategy 1 failed:", err.message);
    }

    if (events.length === 0) {
      console.log("Strategy 2: Generic content scraping...");

      try {
        events = await page.evaluate(() => {
          const extractedEvents = [];

          const allLinks = document.querySelectorAll("a[href]");

          allLinks.forEach((link) => {
            const text = link.textContent.trim();
            const href = link.href;

            if (
              text.length > 10 &&
              text.length < 200 &&
              href.includes("allevents.in") &&
              !href.includes("javascript:") &&
              !href.includes("mailto:") &&
              !href.includes("#") &&
              (text.toLowerCase().includes("event") ||
                text.toLowerCase().includes("workshop") ||
                text.toLowerCase().includes("conference") ||
                text.toLowerCase().includes("meetup") ||
                text.toLowerCase().includes("seminar") ||
                text.toLowerCase().includes("training") ||
                text.toLowerCase().includes("webinar"))
            ) {
              const parent = link.closest("div, article, section, li");
              let date = "TBD";
              let location = "Online";
              let host = "AllEvents Organizer";

              if (parent) {
                const parentText = parent.textContent;

                const datePatterns = [
                  /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/,
                  /\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}/i,
                  /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/i,
                  /\d{4}-\d{2}-\d{2}/,
                ];

                for (const pattern of datePatterns) {
                  const dateMatch = parentText.match(pattern);
                  if (dateMatch) {
                    date = dateMatch[0];
                    break;
                  }
                }

                const locationPatterns = [
                  /(?:at|in|@|venue|location):\s*([^,\n]{3,80})/i,
                  /(?:venue|location|address|place):\s*([^,\n]{3,80})/i,
                  /([A-Z][a-z]+ [A-Z][a-z]+(?:, [A-Z][a-z]+)*)/,
                  /([A-Z][a-z]+ \d{5})/,
                  /([A-Z][a-z]+ [A-Z]{2})/,
                  /(?:held at|taking place at|happening at)\s+([^,\n]{3,80})/i,
                ];

                for (const pattern of locationPatterns) {
                  const locationMatch = parentText.match(pattern);
                  if (
                    locationMatch &&
                    locationMatch[1] &&
                    locationMatch[1].length > 3
                  ) {
                    location = locationMatch[1].trim();
                    break;
                  }
                }

                const onlineKeywords = [
                  "online",
                  "virtual",
                  "webinar",
                  "zoom",
                  "remote",
                  "digital",
                  "livestream",
                ];
                const hasOnlineKeyword = onlineKeywords.some((keyword) =>
                  parentText.toLowerCase().includes(keyword)
                );

                if (hasOnlineKeyword && location === "Online") {
                  location = "Online";
                }

                location = location
                  .replace(/^(at|in|@|venue|location):\s*/i, "")
                  .trim();
                if (location.length > 100) {
                  location = location.substring(0, 100) + "...";
                }
              }

              extractedEvents.push({
                name: text,
                host,
                date,
                time: "TBD",
                location,
                tags: ["AllEvents"],
                link: href,
                source: "AllEvents",
              });
            }
          });

          const uniqueEvents = extractedEvents.filter(
            (event, index, self) =>
              index ===
              self.findIndex(
                (e) => e.name === event.name || e.link === event.link
              )
          );

          return uniqueEvents.slice(0, 50);
        });

        console.log(`Strategy 2 found: ${events.length} events`);
      } catch (err) {
        console.log("Strategy 2 failed:", err.message);
      }
    }

    if (events.length === 0) {
      console.log("Strategy 3: Looking for structured data...");

      try {
        events = await page.evaluate(() => {
          const extractedEvents = [];

          const jsonLdScripts = document.querySelectorAll(
            'script[type="application/ld+json"]'
          );
          jsonLdScripts.forEach((script) => {
            try {
              const data = JSON.parse(script.textContent);
              if (
                data["@type"] === "Event" ||
                (Array.isArray(data) &&
                  data.some((item) => item["@type"] === "Event"))
              ) {
                const events = Array.isArray(data)
                  ? data.filter((item) => item["@type"] === "Event")
                  : [data];
                events.forEach((event) => {
                  extractedEvents.push({
                    name: event.name || "Unknown Event",
                    host: event.organizer?.name || "AllEvents Organizer",
                    date: event.startDate || "TBD",
                    time: event.startDate || "TBD",
                    location:
                      event.location?.name ||
                      event.location?.address ||
                      "Online",
                    tags: ["AllEvents"],
                    link: event.url || window.location.href,
                    source: "AllEvents",
                  });
                });
              }
            } catch (err) {}
          });

          return extractedEvents;
        });

        console.log(`Strategy 3 found: ${events.length} events`);
      } catch (err) {
        console.log("Strategy 3 failed:", err.message);
      }
    }

    console.log(`Total extracted ${events.length} events from AllEvents`);

    if (events.length > 0) {
      console.log("Sample events found:");
      events.slice(0, 5).forEach((event, i) => {
        console.log(`${i + 1}. Name: ${event.name}`);
        console.log(`   Host: ${event.host}`);
        console.log(`   Date: ${event.date}`);
        console.log(
          `   Location: ${event.location} ${
            event.location === "Online" ? "🌐" : "📍"
          }`
        );
        console.log(`   Link: ${event.link}`);
        console.log(`   Tags: ${event.tags.join(", ")}`);
        console.log("---");
      });

      const locationStats = {};
      events.forEach((event) => {
        locationStats[event.location] =
          (locationStats[event.location] || 0) + 1;
      });
      console.log("Location distribution:");
      Object.entries(locationStats).forEach(([location, count]) => {
        console.log(`   ${location}: ${count} events`);
      });
    } else {
      console.log("No events found. Check debug files for page content.");

      try {
        const bodyContent = await page.evaluate(() => {
          const body = document.body;
          const textContent = body.textContent || body.innerText || "";
          return {
            hasContent: textContent.length > 100,
            contentLength: textContent.length,
            hasEvents: textContent.toLowerCase().includes("event"),
            hasLocation:
              textContent.toLowerCase().includes("location") ||
              textContent.toLowerCase().includes("venue"),
            sample: textContent.substring(0, 500),
          };
        });

        console.log("Page content analysis:");
        console.log(`   Has content: ${bodyContent.hasContent}`);
        console.log(`   Content length: ${bodyContent.contentLength}`);
        console.log(`   Contains 'event': ${bodyContent.hasEvents}`);
        console.log(`   Contains location data: ${bodyContent.hasLocation}`);
        console.log(`   Sample content: ${bodyContent.sample}...`);
      } catch (debugErr) {
        console.log(" Could not analyze page content:", debugErr.message);
      }
    }

    const savedEvents = [];
    const seen = new Set();

    for (const event of events) {
      if (!event.name || !event.link || event.name.length < 3) {
        console.log(`Skipping invalid event: ${event.name}`);
        continue;
      }

      if (seen.has(event.link)) {
        console.log(`Skipping duplicate: ${event.name}`);
        continue;
      }
      seen.add(event.link);

      try {
        const exists = await Event.findOne({
          $or: [
            { link: event.link },
            { name: event.name, source: event.source },
          ],
        });

        if (!exists) {
          const newEvent = new Event(event);
          await newEvent.save();
          savedEvents.push(newEvent);
          console.log(`Saved: ${event.name}`);
        } else {
          console.log(`Skipped (exists): ${event.name}`);
        }
      } catch (saveError) {
        console.error(`Error saving event "${event.name}":`, saveError.message);
      }
    }

    console.log(`Saved ${savedEvents.length} new AllEvents events to database`);
    return savedEvents;
  } catch (err) {
    console.error("Error in AllEvents Puppeteer scraper:", err.message);
    console.error("Stack trace:", err.stack);

    if (page) {
      try {
        const errorContent = await page.content();
        fs.writeFileSync("allevents_error_debug.html", errorContent);
        await page.screenshot({
          path: "allevents_error_debug.png",
          fullPage: true,
        });
        console.log("Saved error debug files");
      } catch (debugErr) {
        console.error("Could not save debug files:", debugErr.message);
      }
    }

    return [];
  } finally {
    try {
      if (page && !page.isClosed()) {
        await page.close();
      }
      if (browser) {
        await browser.close();
      }
      console.log("Browser closed successfully");
    } catch (closeError) {
      console.error("Error closing browser:", closeError.message);
    }
  }
};

module.exports = { scrapeAllEvents };
