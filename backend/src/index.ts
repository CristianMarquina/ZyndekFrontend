import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { predictRouter } from './routes/predict';
import { jobsRouter } from './routes/jobs';
import { proteinsRouter } from './routes/proteins';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: true }));
app.use(express.json({ limit: '5mb' }));

// Routes
app.use('/api/predict', predictRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/proteins', proteinsRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'LocalFold Backend',
    zyndek_api: process.env.ZYNDEK_API_URL ? 'configured' : 'missing',
  });
});

app.listen(PORT, () => {
  console.log(`🚀 LocalFold Backend running on http://localhost:${PORT}`);
  console.log(`📡 Zyndek API: ${process.env.ZYNDEK_API_URL}`);
});
