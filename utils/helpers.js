function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Kelly fraction for decimal odds o and win prob p
// f* = (p*o - 1) / (o - 1)
function kellyStake(p, o) {
  const num = p * o - 1;
  const den = o - 1;
  if (den <= 0) return 0;
  return num / den;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function naira(n) {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0
    }).format(n);
  } catch {
    return `₦${Math.round(n).toLocaleString()}`;
  }
}

module.exports = { clamp, kellyStake, round2, naira };
