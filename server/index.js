import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.routes.js';
import outpassRoutes from './routes/outpass.routes.js';
import studentRoutes from './routes/student.routes.js';
import wardenRoutes from './routes/warden.routes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const IS_DEV = process.env.NODE_ENV !== 'production';
// Localhost plus common private LAN ranges, so a phone can use the Vite
// Network URL (e.g. http://10.167.20.231:5173) during development.
const DEV_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})(:\d+)?$/;

const allowOrigin = (origin) => {
  if (!origin) return true; // same-origin requests and curl
  if (origin === FRONTEND_URL) return true;
  return IS_DEV && DEV_ORIGIN.test(origin);
};

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => callback(null, allowOrigin(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
// Profile photos arrive as a compressed JPEG data URL, so the built-in 100 KB
// JSON limit is too small. 6 MB still bounds the request well below the 1.5 MB
// binary the photo route accepts.
app.use(express.json({ limit: '6mb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/outpasses', outpassRoutes);
app.use('/api/warden', wardenRoutes);

app.use('/api/warden', wardenRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Supabase/PostgREST report the fixable part of a failure in `message`,
// `details`, `hint` and `code`. Logging only error.message is what hid the real
// cause of the /api/student/register failure behind the generic 500 card.
const SCHEMA_ERROR_CODES = new Set(['PGRST204', '42703', '23502']);

app.use((error, req, res, next) => {
  console.error(`API error on ${req.method} ${req.originalUrl}:`, {
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
    code: error?.code,
    ...(IS_DEV ? { stack: error?.stack } : {}),
  });

  if (res.headersSent) return next(error);

  if (SCHEMA_ERROR_CODES.has(error?.code)) {
    return res.status(503).json({
      error: 'DATABASE_SCHEMA_OUT_OF_DATE',
      code: error.code,
      message:
        IS_DEV && error.message
          ? error.message
          : 'The hostel database schema is out of date. Run the latest schema migration in the Supabase SQL Editor.',
    });
  }

  return res.status(500).json({
    error: 'SERVER_ERROR',
    code: error?.code || 'SERVER_ERROR',
    // Development shows the exact database reason; production stays generic.
    message:
      IS_DEV && error?.message
        ? error.message
        : 'The hostel server could not complete that request. Try again.',
    ...(IS_DEV ? { details: error?.details ?? null, hint: error?.hint ?? null } : {}),
  });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Hostel Leave API listening on http://localhost:${PORT}`);
});

server.on('error', console.error);

const shutdown = () => {
  server.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
