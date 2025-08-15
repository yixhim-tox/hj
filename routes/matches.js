const express = require('express');
const Match = require('../models/Match');
const router = express.Router();

// GET /api/matches - latest stored matches (predictions included)
router.get('/', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 500);
    const rows = await Match.find().sort({ createdAt: -1 }).limit(limit);
    res.json(rows);
  } catch (err) {
    console.error('GET /api/matches error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
