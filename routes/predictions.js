const express = require('express');
const Match = require('../models/Match');
const { fetchAndStoreLatest } = require('../services/fetchData');

const router = express.Router();

// GET /api/predictions - trigger fetch now (on-demand) and return predictions
router.get('/', async (_req, res) => {
  try {
    const saved = await fetchAndStoreLatest();
    // Only return rows that actually have a pick/confidence
    const rows = saved.filter(r => r.pick && r.confidence >= 60);
    res.json({ count: rows.length, items: rows });
  } catch (err) {
    console.error('GET /api/predictions error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
