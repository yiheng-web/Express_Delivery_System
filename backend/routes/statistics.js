import { Router } from 'express';
import { all } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/statistics/overview
router.get('/overview', authMiddleware, requireRole('admin'), (req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  const packages = all('packages');
  const users = all('users');
  const proxyOrders = all('proxyOrders');
  const notices = all('notices');

  const todayInbound = packages.filter((p) => p.check_in_time && p.check_in_time.startsWith(today)).length;
  const todayOutbound = packages.filter((p) => p.pickup_time && p.pickup_time.startsWith(today)).length;
  const waitingPickup = packages.filter((p) => p.status === 'WAITING_PICKUP').length;
  const exceptionCount = packages.filter((p) => p.status === 'EXCEPTION').length;
  const openProxy = proxyOrders.filter((o) => o.status === 'OPEN').length;
  const avgCredit = users.length > 0 ? Math.round(users.reduce((s, u) => s + (u.credit_score || 0), 0) / users.length) : 0;

  res.json({
    code: 0, message: 'ok',
    data: {
      todayInbound, todayOutbound, waitingPickup, exceptionCount,
      proxyOrders: proxyOrders.length, openProxy,
      totalPackages: packages.length, totalUsers: users.length,
      avgCredit, totalNotices: notices.length,
    },
  });
});

export default router;
