const axios = require('axios');
const Match = require('../models/Match');
const { buildPredictions } = require('./predictor');

// Offline sample to guarantee UI works if API key/rate limit fails
const SAMPLE = [
  {
    sport_key: "soccer_epl",
    sport_title: "EPL",
    commence_time: new Date(Date.now() + 1000 * 60 * 60 * 6).toISOString(),
    home_team: "Chelsea",
    away_team: "Wolves",
    bookmakers: [
      {
        key: "samplebook",
        title: "Sample Book",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            outcomes: [
              { name: "Chelsea", price: 5.4 },
              { name: "Wolves", price: 1.65 },
              { name: "Draw", price: 3.9 }
            ]
          }
        ]
      }
    ]
  },
  {
    sport_key: "soccer_uefa_champs_league",
    sport_title: "UEFA CL",
    commence_time: new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString(),
    home_team: "Benfica",
    away_team: "Dortmund",
    bookmakers: [
      {
        key: "samplebook",
        title: "Sample Book",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            outcomes: [
              { name: "Benfica", price: 2.1 },
              { name: "Dortmund", price: 5.2 },
              { name: "Draw", price: 3.6 }
            ]
          }
        ]
      }
    ]
  }
];

/**
 * Normalize Odds API response (v4) to our internal structure.
 * We only care about H2H market and decimal odds >= 5.0.
 */
function normalizeOddsApi(items) {
  const rows = [];
  for (const game of items) {
    const h2hMarkets = (game.bookmakers || [])
      .map(b => {
        const m = (b.markets || []).find(mm => mm.key === 'h2h');
        if (!m) return null;
        return {
          key: b.key,
          title: b.title,
          last_update: b.last_update ? new Date(b.last_update) : new Date(),
          outcomes: (m.outcomes || []).map(oc => ({
            name: oc.name,
            price: Number(oc.price)
          }))
        };
      })
      .filter(Boolean);

    if (!h2hMarkets.length) continue;

    rows.push({
      sport_key: game.sport_key || 'unknown',
      sport_title: game.sport_title || 'Unknown League',
      commence_time: game.commence_time ? new Date(game.commence_time) : new Date(),
      home_team: game.home_team,
      away_team: game.away_team,
      markets: h2hMarkets
    });
  }
  return rows;
}

async function fetchFromApi() {
  const base = process.env.ODDS_API_BASE || 'https://api.the-odds-api.com/v4/sports/upcoming/odds';
  const key = process.env.SPORTS_API_KEY;
  if (!key) throw new Error('SPORTS_API_KEY missing in .env');

  // Pull upcoming pre-match H2H odds (decimal) for EU region
  const url = `${base}?apiKey=${key}&regions=eu&markets=h2h&oddsFormat=decimal`;
  const { data } = await axios.get(url, { timeout: 15000 });
  return normalizeOddsApi(data || []);
}

/**
 * Fetch latest odds, generate predictions (odds >= 5), and store them.
 * Returns array of saved predictions.
 */
async function fetchAndStoreLatest() {
  let normalized;
  try {
    normalized = await fetchFromApi();
  } catch (err) {
    console.warn('⚠️ Odds API fetch failed, using SAMPLE data:', err.message);
    normalized = normalizeOddsApi(SAMPLE);
  }

  const predictions = buildPredictions(normalized);

  // Upsert by (home_team, away_team, commence_time)
  const saved = [];
  for (const p of predictions) {
    const filter = {
      home_team: p.home_team,
      away_team: p.away_team,
      commence_time: p.commence_time
    };
    const updated = await Match.findOneAndUpdate(filter, p, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    });
    saved.push(updated);
  }
  return saved;
}

module.exports = {
  fetchAndStoreLatest
};
