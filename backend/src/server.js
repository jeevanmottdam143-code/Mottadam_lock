import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/limits.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { startReminderJob } from './services/reminders.js';

const app = express();
app.set('trust proxy', 1); // Render / Vercel sit behind a proxy: needed for correct client IPs and rate limits
app.disable('x-powered-by');
app.use(helmet());
const corsOptions = {
  origin(origin, callback) {
    if (!origin || env.origins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  maxAge: 600,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(express.json({ limit: '100kb' }));
app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api', apiLimiter, routes);
app.get('/', (_req, res) => res.json({ name: 'Mottadams Lock API', status: 'running' }));
app.use(notFound);
app.use((err, req, res, next) => {
  if (err?.message === 'Origin not allowed by CORS') return res.status(403).json({ error: 'Origin not allowed.' });
  return errorHandler(err, req, res, next);
});

app.listen(env.port, () => {
  console.log(`Mottadams Lock API listening on :${env.port} (${env.nodeEnv})`);
  startReminderJob();
});
