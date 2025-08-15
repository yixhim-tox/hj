const { kellyStake, clamp, naira, round2 } = require('../utils/helpers');

/**
 * Build predictions from normalized matches.
 * Rules:
 *  - Consider H2H outcomes with decimal odds >= 5.0
 *  - Compute confidence (60..90) using simple market-quality heuristics
 *  - Compute suggested stake using capped Kelly with bankroll protections
 */
function buildPredictions(matches) {
  const BANKROLL = Number(process.env.BANKROLL || 200000);
  const MAX_FRACTION = 0.02;   // 2% cap
  const MIN_FRACTION = 0.005;  // 0.5% floor

  const rows = [];

  for (const m of matches) {
    // Determine best price per outcome across books
    const best = {};
    for (const b of m.markets) {
      for (const oc of b.outcomes) {
        const key =
          /draw/i.test(oc.name) ? 'draw'
          : oc.name === m.home_team ? 'home'
          : oc.name === m.away_team ? 'away'
          // fallback based on existence
          : (!best.home ? 'home' : !best.away ? 'away' : 'draw');

        if (!best[key] || oc.price > best[key].price) {
          best[key] = { ...oc, book: b.title };
        }
      }
    }

    // Candidate picks: any outcome with odds >= 5.0
    const candidates = Object.entries(best)
      .filter(([_, v]) => v && v.price >= 5.0);

    if (!candidates.length) continue;

    // Market quality heuristic
    const bookCount = m.markets.length;
    const avgTopOdd =
      candidates.reduce((s, [, v]) => s + v.price, 0) / candidates.length;

    // Confidence (60..90):
    // - higher with more bookmakers (market agreement)
    // - slightly higher with higher price if many books post it
    let confidence =
      55 +
      Math.min(20, Math.log2(1 + bookCount) * 10) +   // 0..~20
      Math.min(10, (avgTopOdd - 5) * 1.5);            // 0..~10

    confidence = clamp(confidence, 60, 90);

    // Pick the highest-priced candidate as value
    const [pickKey, pickVal] = candidates.sort((a, b) => b[1].price - a[1].price)[0];
    const picked_team =
      pickKey === 'home' ? m.home_team :
      pickKey === 'away' ? m.away_team : 'Draw';

    // Convert confidence to model probability for Kelly.
    // We map 60..90% → 0.25..0.45 (keeps +EV vs 5.0 odds threshold).
    const p = clamp(0.25 + (confidence - 60) * (0.20 / 30), 0.25, 0.45);
    const o = pickVal.price;

    // Kelly fraction with caps (protect bankroll)
    let frac = kellyStake(p, o);
    if (!Number.isFinite(frac) || frac <= 0) frac = MIN_FRACTION;
    frac = clamp(frac, MIN_FRACTION, MAX_FRACTION);

    const suggestedStake = Math.max(100, Math.floor(BANKROLL * frac)); // min ₦100

    const rationale =
      `Odds ${o.toFixed(2)} across ${bookCount} book(s). ` +
      `Confidence ${confidence}%. Kelly fraction ${round2(frac * 100)}% of bankroll.`;

    rows.push({
      sport_key: m.sport_key,
      sport_title: m.sport_title,
      commence_time: m.commence_time,
      home_team: m.home_team,
      away_team: m.away_team,
      markets: m.markets,

      pick: pickKey,
      picked_team,
      best_odd: o,
      confidence,
      suggestedStake,
      rationale,
      status: 'pre'
    });
  }

  // Sort by confidence desc, then time
  rows.sort((a, b) => (b.confidence - a.confidence) || (new Date(a.commence_time) - new Date(b.commence_time)));

  return rows;
}

module.exports = { buildPredictions };
