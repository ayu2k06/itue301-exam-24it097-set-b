const express = require('express');
const cors = require('cors');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

const app = express();

// 1. Global request logger - applied to every request
app.use(requestLogger);

// 2. CORS: allow the Vite dev server on any localhost port, plus CLIENT_URL from .env
const extraOrigins = (process.env.CLIENT_URL || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      const isLocalhost = !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      callback(null, isLocalhost || extraOrigins.includes(origin));
    },
    exposedHeaders: ['X-Cache'], // lets the browser read the cache header
  })
);

// 3. JSON body parser
app.use(express.json({ limit: '10kb' }));

// 4. Routes (all under /api/v1)
app.get('/api/v1/health', (req, res) => res.status(200).json({ success: true, message: 'MediSlot API is running' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// 5. 404 for unknown routes, then the global error handler LAST
app.use(notFound);
app.use(errorHandler);

module.exports = app;
