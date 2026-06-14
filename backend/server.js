import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import packageRoutes from './routes/packages.js';
import sendOrderRoutes from './routes/sendOrders.js';
import proxyOrderRoutes from './routes/proxyOrders.js';
import noticeRoutes from './routes/notices.js';
import userRoutes from './routes/users.js';
import statisticsRoutes from './routes/statistics.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/send-orders', sendOrderRoutes);
app.use('/api/proxy-orders', proxyOrderRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/users', userRoutes);
app.use('/api/statistics', statisticsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ code: 0, message: 'ok', data: { status: 'running' } });
});

app.listen(PORT, () => {
  console.log(`🚀 Campus Express backend running at http://localhost:${PORT}`);
  console.log(`   API base: http://localhost:${PORT}/api`);
});
