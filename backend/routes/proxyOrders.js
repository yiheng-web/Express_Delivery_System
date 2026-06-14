import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { all, get, insert, update, query } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();

// POST /api/proxy-orders
router.post('/', authMiddleware, requireRole('student'), (req, res) => {
  const { packageId, deliveryAddress, expectedTime, reward } = req.body;
  if (!packageId || !deliveryAddress || !expectedTime || !reward) {
    return res.status(400).json({ code: 400, message: '参数错误：请填写完整代拿信息', data: null });
  }

  // Validate package is WAITING_PICKUP
  const pkg = query('packages', (p) => p.id === packageId && p.status === 'WAITING_PICKUP')[0] || null;
  if (!pkg) {
    return res.status(409).json({ code: 409, message: '只有待取件状态的包裹可以发布代拿', data: null });
  }

  // Check no existing open proxy order for this package
  const existing = query('proxyOrders', (o) => o.package_id === packageId && (o.status === 'OPEN' || o.status === 'ACCEPTED'));
  if (existing.length > 0) {
    return res.status(409).json({ code: 409, message: '该包裹已有进行中的代拿订单', data: null });
  }

  const id = 'proxy' + uuidv4().slice(0, 8);

  insert('proxyOrders', {
    id, package_id: packageId, publisher_id: req.user.userId, taker_id: null,
    delivery_address: deliveryAddress, expected_time: expectedTime,
    reward, status: 'OPEN', rating: null, comment: null,
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
    completed_at: null,
  });

  update('packages', { id: packageId }, { status: 'PROXY_REQUESTED', proxy_flag: 1 });

  const row = get('proxyOrders', { id });
  res.json({
    code: 0, message: 'ok',
    data: {
      id: row.id, packageId: row.package_id, publisherId: row.publisher_id,
      deliveryAddress: row.delivery_address, expectedTime: row.expected_time,
      reward: row.reward, status: row.status, createdAt: row.created_at,
    },
  });
});

// GET /api/proxy-orders/hall
router.get('/hall', authMiddleware, requireRole('student', 'courier'), (req, res) => {
  const rows = all('proxyOrders').filter((r) => r.status === 'OPEN' && r.publisher_id !== req.user.userId);
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const items = rows.map((r) => {
    const pkg = get('packages', { id: r.package_id });
    const publisher = get('users', { id: r.publisher_id });
    return {
      id: r.id, packageId: r.package_id, publisherId: r.publisher_id,
      deliveryAddress: r.delivery_address, expectedTime: r.expected_time,
      reward: r.reward, status: r.status, createdAt: r.created_at,
      package: pkg ? { trackingNumber: pkg.tracking_number, carrier: pkg.carrier, pickupCode: pkg.pickup_code, shelfLocation: pkg.shelf_location } : null,
      publisher: publisher ? { id: publisher.id, name: publisher.name, phone: publisher.phone, creditScore: publisher.credit_score } : null,
    };
  });
  res.json({ code: 0, message: 'ok', data: { items, total: items.length } });
});

// GET /api/proxy-orders/my
router.get('/my', authMiddleware, requireRole('student', 'courier'), (req, res) => {
  const rows = all('proxyOrders').filter((r) => r.publisher_id === req.user.userId || r.taker_id === req.user.userId);
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const items = rows.map((r) => {
    const pkg = get('packages', { id: r.package_id });
    return {
      id: r.id, packageId: r.package_id, publisherId: r.publisher_id,
      takerId: r.taker_id || undefined,
      deliveryAddress: r.delivery_address, expectedTime: r.expected_time,
      reward: r.reward, status: r.status, rating: r.rating,
      comment: r.comment || undefined, createdAt: r.created_at,
      completedAt: r.completed_at || undefined,
      package: pkg ? { trackingNumber: pkg.tracking_number, carrier: pkg.carrier, pickupCode: pkg.pickup_code, shelfLocation: pkg.shelf_location } : null,
    };
  });
  res.json({ code: 0, message: 'ok', data: { items, total: items.length } });
});

// POST /api/proxy-orders/:id/accept
router.post('/:id/accept', authMiddleware, requireRole('student', 'courier'), (req, res) => {
  const order = query('proxyOrders', (o) => o.id === req.params.id && o.status === 'OPEN')[0] || null;
  if (!order) {
    return res.status(409).json({ code: 409, message: '状态冲突：订单已取消或已被接单', data: null });
  }
  if (order.publisher_id === req.user.userId) {
    return res.status(409).json({ code: 409, message: '不能接自己的代拿订单', data: null });
  }

  update('proxyOrders', { id: req.params.id }, { status: 'ACCEPTED', taker_id: req.user.userId });
  update('packages', { id: order.package_id }, { status: 'PROXY_ACCEPTED', proxy_user_id: req.user.userId });

  // Notify publisher
  insert('notices', {
    id: 'n' + uuidv4().slice(0, 8), user_id: order.publisher_id, type: 'PROXY',
    title: '代拿已接单', content: '您的代拿需求已被接单，请等待送达。',
    read_flag: 0, created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  });

  res.json({ code: 0, message: '接单成功', data: { ...order, status: 'ACCEPTED', taker_id: req.user.userId } });
});

// POST /api/proxy-orders/:id/complete
router.post('/:id/complete', authMiddleware, requireRole('student'), (req, res) => {
  const order = query('proxyOrders', (o) => o.id === req.params.id && o.publisher_id === req.user.userId && o.status === 'ACCEPTED')[0] || null;
  if (!order) {
    return res.status(409).json({ code: 409, message: '状态冲突：只有发布人可以确认完成', data: null });
  }

  const { rating, comment } = req.body;
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

  update('proxyOrders', { id: req.params.id }, {
    status: 'COMPLETED', rating: rating || 5, comment: comment || null, completed_at: now,
  });
  update('packages', { id: order.package_id }, { status: 'PICKED_UP', pickup_time: now });

  res.json({ code: 0, message: '确认完成，评价已记录', data: { ...order, status: 'COMPLETED', rating: rating || 5, comment: comment || null, completed_at: now } });
});

// POST /api/proxy-orders/:id/cancel
router.post('/:id/cancel', authMiddleware, (req, res) => {
  const order = query('proxyOrders', (o) => o.id === req.params.id && (o.status === 'OPEN' || o.status === 'ACCEPTED'))[0] || null;
  if (!order) {
    return res.status(409).json({ code: 409, message: '状态冲突', data: null });
  }
  if (order.publisher_id !== req.user.userId && req.user.role !== 'admin') {
    return res.status(403).json({ code: 403, message: '无权限', data: null });
  }

  update('proxyOrders', { id: req.params.id }, { status: 'CANCELLED' });
  update('packages', { id: order.package_id }, { status: 'WAITING_PICKUP', proxy_flag: 0, proxy_user_id: null });

  res.json({ code: 0, message: '已取消', data: { ...order, status: 'CANCELLED' } });
});

export default router;
