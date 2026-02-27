// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const db = require('./database'); // Imports the DB connection

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Health check route
app.get('/api/status', (req, res) => {
    res.json({ message: 'Backend is running and connected to DB!' });
});

// backend/server.js (Additions)
const { scrapeWorldwideTrends } = require('./scraper');

// 1. Route to manually trigger a scrape
app.get('/api/scrape', async (req, res) => {
    // Change this line to use the new worldwide function
    const trends = await scrapeWorldwideTrends(); 
    
    if (trends.length > 0) {
        res.json({ message: 'Scrape successful', data: trends });
    } else {
        res.status(500).json({ message: 'Failed to scrape trends' });
    }
});

// 2. Route to fetch the latest stored trends from your SQLite DB
// 2. Route to fetch the latest stored trends from your SQLite DB
app.get('/api/trends', (req, res) => {
    // We grab the 10 most recently saved trends, THEN sort them by rank 1-10
    const query = `SELECT * FROM (SELECT * FROM trends ORDER BY timestamp DESC LIMIT 10) ORDER BY rank ASC`;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ data: rows });
    });
});

// backend/server.js (Add this below your other routes)

app.get('/api/tweets/:keyword', async (req, res) => {
    // 1. Grab the exact trend you clicked on your dashboard
    const keyword = req.params.keyword;
    
    // 2. Set up the exact options from your RapidAPI snippet
    const options = {
        method: 'GET',
        url: 'https://twitter-x-api.p.rapidapi.com/api/search/top',
        params: {
            keyword: keyword, // We pass the dynamic hashtag here
            count: '10'       // Let's grab the top 10 so we can filter the best ones
        },
        headers: {
            'x-rapidapi-key': process.env.RAPIDAPI_KEY, // Pulling securely from your .env file
            'x-rapidapi-host': 'twitter-x-api.p.rapidapi.com'
        }
    };

    try {
        console.log(`📡 Fetching live tweets for: ${keyword}`);
        const response = await axios.request(options);
        
        // Note: Every API wraps their data differently. 
        // We log the raw response to your terminal just in case we need to see its structure.
        const rawData = response.data.data || response.data.tweets || response.data; 

        // 3. Map the messy API data into our clean React frontend format
       // 3. Map the messy API data into our clean React frontend format
        let formattedTweets = [];
        
        if (Array.isArray(rawData)) {
            formattedTweets = rawData.slice(0, 3).map(tweet => {
                // We use 'id_str' to get the exact Tweet ID
                const tweetId = tweet.id_str;
                
                return {
                    id: tweetId,
                    // Since this specific API endpoint doesn't return the username, 
                    // we will just display a generic "Top Tweet" or try to pull it if it exists.
                    author: tweet.user?.screen_name ? `@${tweet.user.screen_name}` : "🔥 Viral Tweet",
                    
                    // The text is stored in 'full_text'
                    text: tweet.full_text || tweet.text || "No text provided",
                    
                    // The views are stored in 'view_count'
                    views: tweet.view_count || "N/A"
                };
            });
        }

        res.json({ data: formattedTweets });

    } catch (error) {
        console.error("Error fetching live tweets:", error.message);
        res.status(500).json({ error: 'Failed to fetch live tweets' });
    }
});
// backend/server.js (Add this right above app.listen)

// Run the scraper automatically every 10 minutes (10 * 60 * 1000 milliseconds)
setInterval(async () => {
    console.log("⏰ 10-minute timer triggered. Running background scrape...");
    await scrapeWorldwideTrends();
}, 10 * 60 * 1000);

// You can also run it once immediately when the server starts so you don't wait 10 mins
scrapeWorldwideTrends(); 

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
