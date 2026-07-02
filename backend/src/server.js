require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const enquiriesRoutes = require('./routes/enquiries');
const articlesRoutes = require('./routes/articles');
const eventsRoutes = require('./routes/events');
const testimonialsRoutes = require('./routes/testimonials');

const app = express();
const PORT = process.env.PORT || 4000;
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001'
];

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'AI Solutions Backend API',
    version: '1.0.0',
    status: 'running',
    documentation: 'Use /api/* endpoints',
    health: '/api/health'
  });
});

// API documentation route
app.get('/api', (req, res) => {
  res.json({
    message: 'AI Solutions Backend API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: 'GET /api/health',
      auth: {
        login: 'POST /api/auth/login',
        register: 'POST /api/auth/register (requires admin token)',
        logout: 'POST /api/auth/logout'
      },
      enquiries: {
        create: 'POST /api/enquiries',
        list: 'GET /api/enquiries (requires admin token)',
        updateStatus: 'PATCH /api/enquiries/:id/status (requires admin token)',
        delete: 'DELETE /api/enquiries/:id (requires admin token)'
      },
      articles: 'GET /api/articles',
      events: 'GET /api/events',
      testimonials: 'GET /api/testimonials'
    }
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', environment: process.env.NODE_ENV || 'development' });
});

app.use('/api/auth', authRoutes);
app.use('/api/enquiries', enquiriesRoutes);
app.use('/api/articles', articlesRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/testimonials', testimonialsRoutes);

// 404 handler with helpful information
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `The route '${req.method} ${req.path}' does not exist.`,
    availableRoutes: [
      'GET /api/health',
      'POST /api/auth/login',
      'POST /api/auth/register',
      'POST /api/auth/logout',
      'POST /api/enquiries',
      'GET /api/enquiries (requires auth)',
      'PATCH /api/enquiries/:id/status (requires auth)',
      'DELETE /api/enquiries/:id (requires auth)',
      'GET /api/articles',
      'GET /api/events',
      'GET /api/testimonials'
    ]
  });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
