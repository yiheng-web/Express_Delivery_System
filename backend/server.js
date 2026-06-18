import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import packageRoutes from './routes/packages.js';
import sendOrderRoutes from './routes/sendOrders.js';
import proxyOrderRoutes from './routes/proxyOrders.js';
import noticeRoutes from './routes/notices.js';
import userRoutes from './routes/users.js';
import statisticsRoutes from './routes/statistics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Auto-seed database on first run
const dataFile = path.join(__dirname, 'data.json');
if (!fs.existsSync(dataFile)) {
  console.log('📦 首次启动，自动初始化数据库...');
  await import('./init-db.js');
}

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

// Root welcome
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><title>校园快递系统 API</title>
<style>
  body { font-family: -apple-system,"Microsoft YaHei",sans-serif; max-width:640px; margin:60px auto; padding:20px; color:#333; }
  h1 { color:#1677ff; } code { background:#f0f0f0; padding:2px 8px; border-radius:4px; }
  a { color:#1677ff; }
</style></head>
<body>
  <h1>🚀 校园快递收发系统 API</h1>
  <p>后端运行中，端口 ${PORT}</p>
  <h3>快速入口</h3>
  <ul>
    <li>前端页面：<a href="http://localhost:5173">http://localhost:5173</a></li>
    <li>健康检查：<a href="/api/health">/api/health</a></li>
    <li>API 文档：<code>docs/backend-prd.md</code></li>
  </ul>
  <h3>测试账号</h3>
  <p>密码统一 <code>123</code></p>
  <ul>
    <li>管理员：<code>admin</code></li>
    <li>学生：<code>13800000001</code></li>
    <li>快递员：<code>13900000000</code></li>
  </ul>
</body></html>`);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ code: 0, message: 'ok', data: { status: 'running' } });
});

app.listen(PORT, () => {
  console.log(`🚀 Campus Express backend running at http://localhost:${PORT}`);
  console.log(`   API base: http://localhost:${PORT}/api`);
});
