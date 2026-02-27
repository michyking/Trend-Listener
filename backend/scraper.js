const axios = require('axios');
const cheerio = require('cheerio');
const db = require('./database');

async function scrapeWorldwideTrends() {
    try {
        console.log("Fetching global English-speaking trends...");

        // 1. We target the biggest English-speaking X markets
        const regions = ['united-states', 'united-kingdom', 'nigeria', 'canada'];
        const allTrends = [];

        // 2. Fetch all 4 countries at the exact same time
        await Promise.all(regions.map(async (region) => {
            // If the region fails, we catch it so it doesn't crash the others
            try {
                const { data } = await axios.get(`https://trends24.in/${region}/`);
                const $ = cheerio.load(data);
                
                $('.trend-card__list').first().find('li').slice(0, 15).each((index, element) => {
                    const hashtag = $(element).find('a').text().trim();
                    // Still use the regex to strip out any emojis or non-standard characters
                    if (/^[a-zA-Z0-9\s#_.'-]+$/.test(hashtag)) {
                        allTrends.push(hashtag);
                    }
                });
            } catch (err) {
                console.error(`Error fetching ${region}:`, err.message);
            }
        }));

        // 3. Count frequencies (If a trend appears in US, UK, and Nigeria, it gets priority)
        const trendCounts = {};
        allTrends.forEach(tag => {
            trendCounts[tag] = (trendCounts[tag] || 0) + 1;
        });

        // 4. Sort the trends by popularity across the regions
        const sortedTrends = Object.keys(trendCounts).sort((a, b) => trendCounts[b] - trendCounts[a]);
        
        // 5. Take the absolute top 10 true English global trends
        const top10GlobalEnglish = sortedTrends.slice(0, 10).map((tag, index) => ({
            keyword: tag,
            rank: index + 1
        }));

        // 6. Insert into your SQLite database
        db.serialize(() => {
            const stmt = db.prepare(`INSERT OR REPLACE INTO trends (keyword, rank, timestamp) VALUES (?, ?, CURRENT_TIMESTAMP)`);
            top10GlobalEnglish.forEach(trend => {
                stmt.run(trend.keyword, trend.rank);
            });
            stmt.finalize();
        });

        console.log("✅ Top 10 Global English trends saved automatically.");
        return top10GlobalEnglish;
        
    } catch (error) {
        console.error("Scraper Error:", error.message);
        return [];
    }
}

module.exports = { scrapeWorldwideTrends };