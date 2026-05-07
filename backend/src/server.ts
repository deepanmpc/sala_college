import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDatabase } from './db/config.js';
import { seedDataIfEmpty } from './db/seed.js';

// Import routes
import collegesRouter from './routes/colleges.js';
import authRouter from './routes/auth.js';
import compareRouter from './routes/compare.js';
import qaRouter from './routes/qa.js';
import predictorRouter from './routes/predictor.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://[::1]:5173'],
  credentials: true,
}));

// Simple request logging for local development
app.use((req: Request, res: Response, next) => {
  const now = new Date().toISOString();
  console.log(`[${now}] ${req.method} ${req.originalUrl} - Origin: ${req.headers.origin || 'N/A'}`);
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/colleges', collegesRouter);
app.use('/api/auth', authRouter);
app.use('/api/compare', compareRouter);
app.use('/api/qa', qaRouter);
app.use('/api/predictor', predictorRouter);

// Health check
app.get(['/api', '/api/'], (req: Request, res: Response) => {
  res.json({ status: 'OK', message: 'College Discovery Platform API is running' });
});

app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', message: 'College Discovery Platform API is running' });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
});

const startServer = async () => {
  try {
    await connectDatabase();
    await seedDataIfEmpty();
    console.log('✅ MongoDB connected');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }

  app.listen(PORT, () => {
  console.log(`✅ Server is running on port ${PORT}`);
  console.log(`📚 API Documentation:`);
  console.log(`   - GET    /api/colleges`);
  console.log(`   - GET    /api/colleges/:id`);
  console.log(`   - GET    /api/colleges/search`);
  console.log(`   - GET    /api/colleges/filters`);
  console.log(`   - POST   /api/auth/register`);
  console.log(`   - POST   /api/auth/login`);
  console.log(`   - GET    /api/auth/profile`);
  console.log(`   - POST   /api/auth/save-college`);
  console.log(`   - POST   /api/auth/unsave-college`);
  console.log(`   - GET    /api/auth/saved-colleges`);
  console.log(`   - GET    /api/compare`);
  console.log(`   - POST   /api/compare/save`);
  console.log(`   - GET    /api/compare/saved`);
  console.log(`   - GET    /api/qa`);
  console.log(`   - GET    /api/qa/:id`);
  console.log(`   - POST   /api/qa`);
  console.log(`   - POST   /api/qa/answer`);
  console.log(`   - GET    /api/predictor/exams`);
  console.log(`   - POST   /api/predictor/predict`);
  });
};

startServer();

export default app;
