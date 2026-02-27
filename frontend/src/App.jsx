import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTrend, setActiveTrend] = useState(null);
  const [tweets, setTweets] = useState([]);
  const [loadingTweets, setLoadingTweets] = useState(false);

  const fetchTrends = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/trends');
      setTrends(response.data.data);
    } catch (error) {
      console.error("Error fetching trends:", error);
    }
  };

  const handleScrape = async () => {
    setLoading(true);
    try {
      await axios.get('http://localhost:5000/api/scrape');
      await fetchTrends();
    } catch (error) {
      alert("Failed to scrape. Check backend terminal.");
    }
    setLoading(false);
  };

  // NEW: Function to fetch tweets when you click a trend
  const fetchViralTweets = async (keyword) => {
    if (activeTrend === keyword) {
      setActiveTrend(null); // Close the panel if clicked again
      return;
    }
    
    setActiveTrend(keyword);
    setLoadingTweets(true);
    
    try {
      // Remove the '#' so the API searches correctly
      const cleanKeyword = keyword.replace('#', '');
      const response = await axios.get(`http://localhost:5000/api/tweets/${cleanKeyword}`);
      setTweets(response.data.data);
    } catch (error) {
      console.error("Error fetching tweets:", error);
    }
    setLoadingTweets(false);
  };

  useEffect(() => {
    fetchTrends();
    const interval = setInterval(() => fetchTrends(), 60 * 1000); 
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>🌍 X Trend Monitor</h1>
        <p>Real-time global impression targets</p>
      </header>
      
      <button className={`scrape-btn ${loading ? 'loading' : ''}`} onClick={handleScrape} disabled={loading}>
        {loading ? 'Scanning the timeline...' : 'Fetch Latest Trends'}
      </button>
      
      <div className="trends-card">
        {trends.length > 0 ? (
          <ul className="trends-list">
            {trends.map((trend) => (
              <li key={trend.id} className="trend-wrapper">
                <div className="trend-item" onClick={() => fetchViralTweets(trend.keyword)}>
                  <div className="trend-info">
                    <span className="trend-rank">#{trend.rank}</span>
                    <span className="trend-keyword">{trend.keyword}</span>
                  </div>
                  <span className="trend-time">
                    {new Date(trend.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
                
                {/* NEW: The dropdown panel showing the tweets */}
                {activeTrend === trend.keyword && (
                  <div className="tweets-panel">
                    {loadingTweets ? (
                      <p className="loading-text">Finding viral tweets...</p>
                    ) : (
                      tweets.map((tweet, i) => (
                        <div key={i} className="tweet-card">
                          <div className="tweet-header">
                            <span className="tweet-author">{tweet.author}</span>
                            <span className="tweet-views">👀 {tweet.views} views</span>
                          </div>
                          <p className="tweet-text">{tweet.text}</p>
                          <a 
                            href={`https://x.com/i/web/status/${tweet.id}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="reply-btn"
                          >
                            Reply on X
                          </a>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state"><p>No trends found in the database.</p></div>
        )}
      </div>
    </div>
  );
}

export default App;