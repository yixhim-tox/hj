require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');
const cron = require('node-cron');

const connectDB = require('./config/db');
const matchesRouter = require('./routes/matches');
const predictionsRouter = require('./routes/predictions');
const { fetchAndStoreLatest } = require('./services/fetchData');
const app = express();

// --- Security / parsing ---
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// --- DB ---
connectDB();

// --- API routes ---
app.use('/api/matches', matchesRouter);
app.use('/api/predictions', predictionsRouter);

// --- Static frontend (public/) ---
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
app.get('/', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// --- Background fetch: every 5 minutes ---
cron.schedule('*/5 * * * *', async () => {
  try {
    await fetchAndStoreLatest();
  } catch (err) {
    console.error('CRON fetch error:', err.message);
  }
});

// --- Start ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Sports Predictor running on http://localhost:${PORT}`);
});
