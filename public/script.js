const el = (q) => document.querySelector(q);
const body = (id) => document.getElementById(id);

const fmtTime = (iso) => {
  const d = new Date(iso);
  return d.toLocaleString();
};

const toBadge = (txt, cls) => `<span class="badge ${cls || ''}">${txt}</span>`;

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function renderPredictions(list) {
  const tb = body('pred-body');
  tb.innerHTML = '';
  for (const r of list) {
    const tr = document.createElement('tr');

    const when = fmtTime(r.commence_time);
    const league = r.sport_title || r.sport_key || '-';
    const match = `${r.home_team} vs ${r.away_team}`;
    const pick = r.picked_team || r.pick;
    const odd = Number(r.best_odd || 0).toFixed(2);
    const conf = `${Number(r.confidence || 0).toFixed(0)}%`;
    const stake = `₦${Number(r.suggestedStake || 0).toLocaleString()}`;
    const rationale = r.rationale || '';

    tr.innerHTML = `
      <td>${when}</td>
      <td>${league}</td>
      <td>${match}</td>
      <td>${toBadge(pick, 'pick')}</td>
      <td>${toBadge(odd, 'odd')}</td>
      <td>${toBadge(conf, 'conf')}</td>
      <td class="money">${stake}</td>
      <td><small>${rationale}</small></td>
    `;
    tb.appendChild(tr);
  }
}

function renderStored(list) {
  const tb = body('stored-body');
  tb.innerHTML = '';
  for (const r of list) {
    const tr = document.createElement('tr');
    const saved = fmtTime(r.createdAt || Date.now());
    const league = r.sport_title || r.sport_key || '-';
    const match = `${r.home_team} vs ${r.away_team}`;
    const pick = r.picked_team || r.pick || '-';
    const odd = Number(r.best_odd || 0).toFixed(2);
    const conf = `${Number(r.confidence || 0).toFixed(0)}%`;
    const stake = `₦${Number(r.suggestedStake || 0).toLocaleString()}`;
    tr.innerHTML = `
      <td>${saved}</td>
      <td>${league}</td>
      <td>${match}</td>
      <td>${toBadge(pick, 'pick')}</td>
      <td>${toBadge(odd, 'odd')}</td>
      <td>${toBadge(conf, 'conf')}</td>
      <td class="money">${stake}</td>
    `;
    tb.appendChild(tr);
  }
}

async function loadAll({ manual = false } = {}) {
  try {
    el('#status').textContent = manual ? 'Refreshing…' : 'Loading…';

    const bank = Number((window.BANKROLL || 0)) || Number('' + (document.documentElement.dataset.bankroll || 0));
    el('#bankroll').textContent = bank ? `Bankroll: ₦${bank.toLocaleString()}` : '';

    // Trigger a fresh prediction build (also runs on a 5-min cron on server)
    const preds = await fetchJSON('/api/predictions');
    renderPredictions(preds.items || []);

    // Also show recently stored rows
    const stored = await fetchJSON('/api/matches?limit=25');
    renderStored(stored || []);

    el('#status').textContent = `Loaded ${preds.count || 0} predictions`;
  } catch (err) {
    console.error(err);
    el('#status').textContent = 'Could not load data. Is the server running?';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const bankroll = Number((window.BANKROLL || 0)) || Number((document.documentElement.dataset.bankroll || 0));
  el('#bankroll').textContent = bankroll ? `Bankroll: ₦${bankroll.toLocaleString()}` : '';

  el('#refresh').addEventListener('click', () => loadAll({ manual: true }));

  loadAll();
  // auto-refresh every 5 minutes (300000 ms)
  setInterval(loadAll, 300000);
});
