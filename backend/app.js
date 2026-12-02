const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const ErrorHandler = require('./middleware/error');
const product = require('./controller/product');
const orders = require('./controller/orders');
const user = require('./controller/user');

const app = express();
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean)
);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: the origin is not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.get('/healthz', (_req, res) => res.status(200).json({ status: 'ok' }));

const imageOptions = {
  index: false,
  setHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
  },
};
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), imageOptions));
app.use('/products', express.static(path.join(__dirname, 'products'), imageOptions));
app.use('/api/v2/user', user);
app.use('/api/v2/product', product);
app.use('/api/v2/orders', orders);

app.use(['/api', '/uploads', '/products'], (_req, res) => {
  res.status(404).json({ message: 'Not found' });
});

if (process.env.NODE_ENV === 'production') {
  const frontend = path.join(__dirname, '../frontend/dist');
  app.use(express.static(frontend));
  app.get('*', (req, res, next) => {
    if (!req.accepts('html') || path.extname(req.path)) return next();
    res.sendFile(path.join(frontend, 'index.html'));
  });
}
app.use(ErrorHandler);

module.exports = app;
