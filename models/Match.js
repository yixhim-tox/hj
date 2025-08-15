const { Schema, model } = require('mongoose');

const OutcomeSchema = new Schema(
  {
    name: String, // e.g., "home", "away", "draw", or team name
    price: Number // decimal odds like 5.2
  },
  { _id: false }
);

const BookSchema = new Schema(
  {
    key: String,        // bookmaker key
    title: String,      // bookmaker name
    last_update: Date,
    outcomes: [OutcomeSchema]
  },
  { _id: false }
);

const MatchSchema = new Schema(
  {
    sport_key: String,
    sport_title: String,
    commence_time: Date,
    home_team: String,
    away_team: String,
    markets: [BookSchema],

    // Prediction fields
    pick: String,            // e.g., "home", "away", "draw"
    picked_team: String,     // friendly name
    best_odd: Number,
    confidence: Number,      // 60..90 (%)
    suggestedStake: Number,  // in Naira
    rationale: String,

    // Housekeeping & result tracking
    status: { 
      type: String, 
      enum: ['pre', 'won', 'lost'], 
      default: 'pre' 
    }, // pre = before match, won/lost = after match
    resultCheckedAt: Date    // when we marked win/loss
  },
  { timestamps: true }
);

module.exports = model('Match', MatchSchema);
