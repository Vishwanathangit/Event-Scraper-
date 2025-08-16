const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs");
const Event = require("../models/eventModel");

const scrapeMeetup = async () => {
  try {
    console.log("Starting enhanced Meetup scraper...");

    const headers = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.5",
      "Accept-Encoding": "gzip, deflate",
      Connection: "keep-alive",
      "Upgrade-Insecure-Requests": "1",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
    };

    const urls = [
      "https://www.meetup.com/find/?keywords=tech&source=EVENTS",
      "https://www.meetup.com/find/?keywords=technology&source=EVENTS",
      "https://www.meetup.com/find/?keywords=programming&source=EVENTS",
      "https://www.meetup.com/find/?keywords=developer&source=EVENTS",
      "https://www.meetup.com/find/?keywords=startup&source=EVENTS",
      "https://www.meetup.com/find/?keywords=networking&source=EVENTS",
      "https://www.meetup.com/find/?keywords=business&source=EVENTS",
      "https://www.meetup.com/find/?keywords=workshop&source=EVENTS",
      "https://www.meetup.com/find/?keywords=conference&source=EVENTS",
      "https://www.meetup.com/find/?keywords=webinar&source=EVENTS",
    ];

    let allEvents = [];
    const MAX_EVENTS_PER_PAGE = 50;

    for (const [index, url] of urls.entries()) {
      try {
        console.log(`Scraping URL ${index + 1}/${urls.length}: ${url}`);

        const response = await axios.get(url, {
          headers,
          timeout: 20000,
          maxRedirects: 5,
          validateStatus: function (status) {
            return status >= 200 && status < 300;
          },
        });

        if (
          response.data.includes("Access denied") ||
          response.data.includes("blocked") ||
          response.data.includes("captcha") ||
          response.data.includes("Please verify you are human")
        ) {
          console.log("Detected access restriction or captcha for:", url);
          continue;
        }

        const $ = cheerio.load(response.data);

        if (index === 0) {
          fs.writeFileSync("meetup_debug.html", response.data);
          console.log("📸 Saved debug HTML for first URL");
        }

        console.log(`Page title: ${$("title").text()}`);
        console.log(`Page content length: ${response.data.length}`);

        const events = [];

        const selectors = [
          {
            name: "meetup-event-card",
            container:
              "[data-testid='event-card'], [data-event-id], .event-card",
            name: "h3 a, h2 a, .event-title a, .eventCard-title a, [data-testid='event-title'] a",
            host: ".event-host, .group-name, .organizer-name, .groupName, .organizer, [data-testid='group-name']",
            date: ".event-date, .date-time, .date, .eventCard-date, [data-testid='event-date']",
            time: ".event-time, .time, .eventCard-time, [data-testid='event-time']",
            location:
              ".event-location, .location, .venue, .eventCard-location, [data-testid='event-location']",
            tags: ".event-tags a, .tags a, .category, .eventCard-topics, .topics, [data-testid='event-tags']",
            link: "h3 a, h2 a, .event-title a, .eventCard-title a, [data-testid='event-title'] a",
          },
          {
            name: "search-result",
            container: ".search-result, .event-item, .event-listing",
            name: ".event-name a, .title a, h3 a, h2 a",
            host: ".group-info, .organizer, .group-name, .host-name",
            date: ".event-date-time, .date, .event-date",
            time: ".time, .event-time",
            location: ".event-location, .location, .event-venue",
            tags: ".event-tags, .category, .event-topics, .tags",
            link: ".event-name a, .title a, h3 a, h2 a",
          },
          {
            name: "generic-event",
            container: ".event, [class*='event-'], article",
            name: "h1 a, h2 a, h3 a, h4 a, [class*='title'] a, [class*='name'] a",
            host: "[class*='group'], [class*='host'], [class*='organizer']",
            date: "[class*='date'], [class*='time'], time",
            time: "[class*='time']",
            location: "[class*='location'], [class*='venue'], [class*='place']",
            tags: "[class*='tag'], [class*='category'], [class*='topic']",
            link: "h1 a, h2 a, h3 a, h4 a, [class*='title'] a, [class*='name'] a",
          },
        ];

        for (const selector of selectors) {
          let selectorEvents = [];
          const containers = $(selector.container);

          console.log(
            `Trying selector "${selector.name}": found ${containers.length} containers`
          );

          containers.each((eventIndex, element) => {
            if (eventIndex >= MAX_EVENTS_PER_PAGE) return false;

            try {
              const $element = $(element);

              const name = $element.find(selector.name).text().trim();
              const host = $element.find(selector.host).text().trim();
              const date = $element.find(selector.date).text().trim();
              const time = $element.find(selector.time).text().trim();
              let location = $element.find(selector.location).text().trim();
              const link = $element.find(selector.link).attr("href");

              if (!location || location.length < 3) {
                location = "Online";

                const elementText = $element.text();

                const locationPatterns = [
                  /(?:at|in|@|venue|location|address|place):\s*([^,\n]{3,80})/i,
                  /(?:venue|location|address|place):\s*([^,\n]{3,80})/i,
                  /([A-Z][a-z]+ [A-Z][a-z]+(?:, [A-Z][a-z]+)*)/,
                  /([A-Z][a-z]+ \d{5})/,
                  /([A-Z][a-z]+ [A-Z]{2})/,
                  /(?:held at|taking place at|happening at|located at)\s+([^,\n]{3,80})/i,
                  /(?:address|located):\s*([^,\n]{3,80})/i,
                  /\b([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/g,
                ];

                for (const pattern of locationPatterns) {
                  const locationMatch = elementText.match(pattern);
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
                  "web-based",
                ];
                const hasOnlineKeyword = onlineKeywords.some((keyword) =>
                  elementText.toLowerCase().includes(keyword)
                );

                if (hasOnlineKeyword) {
                  location = "Online";
                }

                location = location
                  .replace(/^(at|in|@|venue|location|address|place):\s*/i, "")
                  .trim();
                if (location.length > 100) {
                  location = location.substring(0, 100) + "...";
                }
              }

              let tags = ["Meetup"];
              $element.find(selector.tags).each((i, tag) => {
                const tagText = $(tag).text().trim();
                if (tagText && tagText.length < 50 && tagText.length > 1) {
                  tags.push(tagText);
                }
              });

              const contentText = $element.text().toLowerCase();
              const additionalTags = [];

              const tagKeywords = [
                "javascript",
                "python",
                "react",
                "node",
                "aws",
                "docker",
                "kubernetes",
                "ai",
                "machine learning",
                "blockchain",
                "cryptocurrency",
                "startup",
                "networking",
                "conference",
                "workshop",
                "seminar",
                "training",
                "business",
                "marketing",
                "design",
                "ux",
                "ui",
                "data science",
              ];

              tagKeywords.forEach((keyword) => {
                if (
                  contentText.includes(keyword) &&
                  !tags.some((tag) => tag.toLowerCase().includes(keyword))
                ) {
                  additionalTags.push(
                    keyword.charAt(0).toUpperCase() + keyword.slice(1)
                  );
                }
              });

              tags = [...tags, ...additionalTags.slice(0, 3)];

              if (name && name.length > 5 && link) {
                const fullLink = link.startsWith("http")
                  ? link
                  : `https://www.meetup.com${link}`;

                const isDuplicate = selectorEvents.some(
                  (event) => event.name === name || event.link === fullLink
                );

                if (!isDuplicate) {
                  selectorEvents.push({
                    name,
                    host: host || "Meetup Organizer",
                    date: date || "TBD",
                    time: time || "TBD",
                    location: location || "Online",
                    tags: [...new Set(tags)],
                    link: fullLink,
                    source: "Meetup",
                  });
                }
              }
            } catch (elementError) {
              console.log(
                `Error extracting event from element:`,
                elementError.message
              );
            }
          });

          if (selectorEvents.length > 0) {
            console.log(
              `Found ${selectorEvents.length} events using selector: ${selector.name}`
            );
            events.push(...selectorEvents);
            break;
          }
        }

        if (events.length === 0) {
          console.log("🔍 Strategy 2: Generic link-based extraction...");

          const linkEvents = [];
          $('a[href*="events"]').each((i, link) => {
            if (i >= MAX_EVENTS_PER_PAGE) return false;

            const $link = $(link);
            const text = $link.text().trim();
            const href = $link.attr("href");

            if (
              text.length > 10 &&
              text.length < 200 &&
              href &&
              href.includes("meetup.com") &&
              !href.includes("javascript:") &&
              !href.includes("mailto:") &&
              !href.includes("#")
            ) {
              const parent = $link.closest("div, article, section, li");
              let date = "TBD";
              let location = "Online";
              let host = "Meetup Organizer";

              if (parent.length > 0) {
                const parentText = parent.text();

                const datePatterns = [
                  /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/,
                  /\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}/i,
                  /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/i,
                  /\d{4}-\d{2}-\d{2}/,
                  /(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,?\s+\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i,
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
                ];
                const hasOnlineKeyword = onlineKeywords.some((keyword) =>
                  parentText.toLowerCase().includes(keyword)
                );

                if (hasOnlineKeyword) {
                  location = "Online";
                }

                location = location
                  .replace(/^(at|in|@|venue|location):\s*/i, "")
                  .trim();
                if (location.length > 100) {
                  location = location.substring(0, 100) + "...";
                }
              }

              const fullLink = href.startsWith("http")
                ? href
                : `https://www.meetup.com${href}`;

              linkEvents.push({
                name: text,
                host,
                date,
                time: "TBD",
                location,
                tags: ["Meetup"],
                link: fullLink,
                source: "Meetup",
              });
            }
          });

          if (linkEvents.length > 0) {
            console.log(`Strategy 2 found ${linkEvents.length} events`);
            events.push(...linkEvents);
          }
        }

        console.log(`Total events found from ${url}: ${events.length}`);

        if (events.length > 0) {
          console.log("Sample events found:");
          events.slice(0, 3).forEach((event, i) => {
            console.log(`${i + 1}. Name: ${event.name}`);
            console.log(`   Host: ${event.host}`);
            console.log(`   Date: ${event.date}`);
            console.log(
              `   Location: ${event.location} ${
                event.location === "Online" ? "🌐" : "📍"
              }`
            );
            console.log(`   Tags: ${event.tags.join(", ")}`);
            console.log("---");
          });
        } else {
          console.log("No events found for this URL");

          const bodyText = $("body").text();
          console.log(" Page content analysis:");
          console.log(`   Content length: ${bodyText.length}`);
          console.log(
            `   Contains 'event': ${bodyText.toLowerCase().includes("event")}`
          );
          console.log(
            `   Contains 'meetup': ${bodyText.toLowerCase().includes("meetup")}`
          );
          console.log(`   Sample content: ${bodyText.substring(0, 300)}...`);
        }

        allEvents = allEvents.concat(events);

        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (urlError) {
        console.log(`Error scraping ${url}:`, urlError.message);

        if (urlError.response) {
          const errorFilename = `meetup_error_${index}.html`;
          fs.writeFileSync(
            errorFilename,
            urlError.response.data || "No response data"
          );
          console.log(`Saved error debug file: ${errorFilename}`);
        }

        continue;
      }
    }

    console.log(`Processing ${allEvents.length} total events...`);

    const uniqueEvents = [];
    const seen = new Set();

    for (const event of allEvents) {
      const key = `${event.name.toLowerCase().trim()}-${event.link}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueEvents.push(event);
      }
    }

    console.log(`Found ${uniqueEvents.length} unique events total`);

    const locationStats = {};
    uniqueEvents.forEach((event) => {
      locationStats[event.location] = (locationStats[event.location] || 0) + 1;
    });
    console.log("Location distribution:");
    Object.entries(locationStats).forEach(([location, count]) => {
      console.log(`   ${location}: ${count} events`);
    });

    const savedEvents = [];
    const seen2 = new Set();

    for (const event of uniqueEvents) {
      if (!event.name || !event.link || event.name.length < 3) {
        console.log(`Skipping invalid event: ${event.name}`);
        continue;
      }

      if (seen2.has(event.link)) {
        console.log(`Skipping duplicate: ${event.name}`);
        continue;
      }
      seen2.add(event.link);

      try {
        const existingEvent = await Event.findOne({
          $or: [
            { link: event.link },
            { name: event.name, source: event.source },
          ],
        });

        if (!existingEvent) {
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

    console.log(`Saved ${savedEvents.length} new Meetup events to database`);
    return savedEvents;
  } catch (error) {
    console.error(" Error in Meetup scraper:", error.message);
    console.error("Stack trace:", error.stack);

    const errorInfo = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    };
    fs.writeFileSync(
      "meetup_error_log.json",
      JSON.stringify(errorInfo, null, 2)
    );
    console.log("📸 Saved error log to meetup_error_log.json");

    return [];
  }
};

module.exports = { scrapeMeetup };
