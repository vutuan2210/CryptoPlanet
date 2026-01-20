import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import cryptocurrencyRoutes from './routes/cryptocurrency.js';
import tradingRoutes from './routes/trading.js';
import adminRoutes from './routes/admin.js';

dotenv.config();
connectDB();

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json());

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Crypto Planet API running' });
});

// Auth routes
app.use('/api/auth', authRoutes);

// Cryptocurrency routes
app.use('/api/cryptocurrencies', cryptocurrencyRoutes);

// Trading routes
app.use('/api/trading', tradingRoutes);

// Admin routes
app.use('/api/admin', adminRoutes);

export default app;
