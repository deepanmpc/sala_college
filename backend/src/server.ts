import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db/config.js';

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
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/colleges', collegesRouter);
app.use('/api/auth', authRouter);
app.use('/api/compare', compareRouter);
app.use('/api/qa', qaRouter);
app.use('/api/predictor', predictorRouter);

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', message: 'College Discovery Platform API is running' });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
});

// Start server
app.listen(PORT, async () => {
  try {
    // Test database connection
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connected:', result.rows[0]);
  } catch (error) {
    console.error('❌ Database connection failed:', error);
  }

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

export default app;
