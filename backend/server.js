require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();

// Render/other hosts sit behind one proxy; needed for correct client IPs in rate limiting
app.set('trust proxy', 1);

// Middleware
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Slow down password guessing on login/register
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Bahut zyada try kiye. 15 minute baad try karo.' },
});

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/workshops', require('./routes/workshops'));
app.use('/api/notifications', require('./routes/notifications'));

// Health check
app.get('/', (req, res) => {
  res.json({ message: '🌾 Rural Skill Workshop API is running!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handler (Express 5 forwards errors thrown in async routes here)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON body.' });
  }
  console.error('❌', err);
  res.status(500).json({ success: false, message: 'Server error. Thodi der baad try karo.' });
});

const start = async () => {
  if (!process.env.JWT_SECRET) {
    console.error('❌ JWT_SECRET missing in .env');
    process.exit(1);
  }
  await connectDB();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
};

if (require.main === module) start();

module.exports = app;
