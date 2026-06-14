import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { all, get, insert, update, query } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();

// POST /api/send-orders
router.post('/', authMiddleware, requireRole('student'), (req, res) => {
  const { receiverName, receiverPhone, destination, remark } = req.body;
  if (!receiverName || !receiverPhone || !destination) {
    return res.status(400).json({ code: 400, message: '参数错误：收件人姓名、电话和地址必填', data: null });
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const packageId = 'pkg' + uuidv4().slice(0, 8);
  const trackingNumber = 'SEND' + Math.floor(100000 + Math.random() * 900000);
  const sendId = 'send' + uuidv4().slice(0, 8);

  insert('packages', {
    id: packageId, tracking_number: trackingNumber, carrier: '校园寄件',
    recipient_name: receiverName, recipient_phone: receiverPhone,
    recipient_id: null, sender_id: req.user.userId,
    shelf_location: '', pickup_code: '', status: 'SENDING_REQUESTED',
    check_in_time: null, pickup_time: null, proxy_flag: 0,
    proxy_user_id: null, destination, remark: remark || null,
    exception_reason: null, created_at: now, updated_at: now,
  });

  insert('sendOrders', {
    id: sendId, package_id: packageId, sender_id: req.user.userId,
    receiver_name: receiverName, receiver_phone: receiverPhone,
    destination, status: 'SENDING_REQUESTED', created_at: now,
  });

  const row = get('sendOrders', { id: sendId });
  const pkg = get('packages', { id: packageId });
  res.json({
    code: 0, message: 'ok',
    data: {
      id: row.id, packageId: row.package_id, senderId: row.sender_id,
      receiverName: row.receiver_name, receiverPhone: row.receiver_phone,
      destination: row.destination, status: row.status, createdAt: row.created_at,
      trackingNumber: pkg.tracking_number,
    },
  });
});

// GET /api/send-orders/my
router.get('/my', authMiddleware, requireRole('student'), (req, res) => {
  const rows = all('sendOrders').filter((r) => r.sender_id === req.user.userId);
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const items = rows.map((r) => ({
    id: r.id, packageId: r.package_id, senderId: r.sender_id,
    receiverName: r.receiver_name, receiverPhone: r.receiver_phone,
    destination: r.destination, status: r.status, createdAt: r.created_at,
  }));
  res.json({ code: 0, message: 'ok', data: { items, total: items.length } });
});

// GET /api/send-orders/pending
router.get('/pending', authMiddleware, requireRole('courier'), (req, res) => {
  const rows = all('sendOrders').filter((r) => r.status === 'SENDING_REQUESTED');
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const items = rows.map((r) => ({
    id: r.id, packageId: r.package_id, senderId: r.sender_id,
    receiverName: r.receiver_name, receiverPhone: r.receiver_phone,
    destination: r.destination, status: r.status, createdAt: r.created_at,
  }));
  res.json({ code: 0, message: 'ok', data: { items, total: items.length } });
});

// POST /api/send-orders/:id/collect
router.post('/:id/collect', authMiddleware, requireRole('courier'), (req, res) => {
  const order = query('sendOrders', (r) => r.id === req.params.id && r.status === 'SENDING_REQUESTED')[0] || null;
  if (!order) {
    return res.status(409).json({ code: 409, message: '状态冲突，订单不存在或已揽收', data: null });
  }

  update('sendOrders', { id: req.params.id }, { status: 'IN_TRANSIT' });
  update('packages', { id: order.package_id }, { status: 'IN_TRANSIT' });

  res.json({ code: 0, message: '揽收确认成功', data: { ...order, status: 'IN_TRANSIT' } });
});

export default router;
