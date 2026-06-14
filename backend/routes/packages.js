import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { all, get, insert, update, query } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();

function formatPackage(row) {
  return {
    id: row.id,
    trackingNumber: row.tracking_number,
    carrier: row.carrier,
    recipientName: row.recipient_name,
    recipientPhone: row.recipient_phone,
    recipientId: row.recipient_id || undefined,
    senderId: row.sender_id || undefined,
    shelfLocation: row.shelf_location,
    pickupCode: row.pickup_code,
    status: row.status,
    checkInTime: row.check_in_time || undefined,
    pickupTime: row.pickup_time || undefined,
    proxyFlag: !!row.proxy_flag,
    proxyUserId: row.proxy_user_id || undefined,
    destination: row.destination || undefined,
    remark: row.remark || undefined,
    exceptionReason: row.exception_reason || undefined,
    createdAt: row.created_at,
  };
}

// GET /api/packages - admin/courier list
router.get('/', authMiddleware, requireRole('admin', 'courier'), (req, res) => {
  const { status, phone, trackingNumber } = req.query;
  let rows = all('packages');

  if (status) rows = rows.filter((r) => r.status === status);
  if (phone) rows = rows.filter((r) => r.recipient_phone === phone);
  if (trackingNumber) rows = rows.filter((r) => r.tracking_number.includes(trackingNumber));

  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  res.json({ code: 0, message: 'ok', data: { items: rows.map(formatPackage), total: rows.length } });
});

// GET /api/packages/my - student's own packages
router.get('/my', authMiddleware, requireRole('student', 'admin'), (req, res) => {
  const userId = req.user.userId;
  const rows = query('packages', (r) => r.recipient_id === userId || r.sender_id === userId);
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  res.json({ code: 0, message: 'ok', data: { items: rows.map(formatPackage), total: rows.length } });
});

// POST /api/packages/inbound
router.post('/inbound', authMiddleware, requireRole('admin', 'courier'), (req, res) => {
  const { trackingNumber, carrier, recipientPhone, recipientName, shelfLocation } = req.body;
  if (!trackingNumber || !carrier || !recipientPhone) {
    return res.status(400).json({ code: 400, message: '参数错误：快递单号、快递公司和收件人手机号必填', data: null });
  }

  // Check duplicate tracking number
  if (get('packages', { tracking_number: trackingNumber })) {
    return res.status(409).json({ code: 409, message: '快递单号已存在，不允许重复入库', data: null });
  }

  // Find matched user
  const matched = query('users', (u) => u.phone === recipientPhone && u.role === 'student')[0] || null;

  // Generate unique pickup code
  let pickupCode;
  do {
    pickupCode = Math.floor(100000 + Math.random() * 900000).toString();
  } while (query('packages', (p) => p.pickup_code === pickupCode && p.status !== 'PICKED_UP').length > 0);

  const id = 'pkg' + uuidv4().slice(0, 8);
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

  insert('packages', {
    id, tracking_number: trackingNumber, carrier,
    recipient_name: recipientName || matched?.name || '未匹配用户',
    recipient_phone: recipientPhone, recipient_id: matched?.id || null,
    sender_id: null, shelf_location: shelfLocation || '',
    pickup_code: pickupCode, status: 'WAITING_PICKUP',
    check_in_time: now, pickup_time: null, proxy_flag: 0,
    proxy_user_id: null, destination: null, remark: null,
    exception_reason: null, created_at: now, updated_at: now,
  });

  // Create notice if matched
  if (matched) {
    insert('notices', {
      id: 'n' + uuidv4().slice(0, 8), user_id: matched.id, type: 'PICKUP',
      title: '包裹已到站',
      content: `${carrier} 包裹 ${trackingNumber} 已入库，取件码 ${pickupCode}，货架 ${shelfLocation || '待分配'}。`,
      read_flag: 0, created_at: now,
    });
  }

  const row = get('packages', { id });
  res.json({ code: 0, message: 'ok', data: formatPackage(row) });
});

// POST /api/packages/verify-pickup
router.post('/verify-pickup', authMiddleware, requireRole('admin'), (req, res) => {
  const { pickupCode } = req.body;
  if (!pickupCode) {
    return res.status(400).json({ code: 400, message: '参数错误', data: null });
  }

  const pkg = query('packages', (p) => p.pickup_code === pickupCode && p.status !== 'PICKED_UP')[0] || null;
  if (!pkg) {
    return res.status(404).json({ code: 404, message: '取件码无效或包裹已出库', data: null });
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  update('packages', { id: pkg.id }, { status: 'PICKED_UP', pickup_time: now, updated_at: now });

  res.json({ code: 0, message: '核销成功，包裹已签收出库', data: formatPackage({ ...pkg, status: 'PICKED_UP', pickup_time: now }) });
});

// PATCH /api/packages/:id/status
router.patch('/:id/status', authMiddleware, requireRole('admin', 'courier'), (req, res) => {
  const { id } = req.params;
  const { status, shelfLocation, pickupCode, checkInTime, pickupTime, exceptionReason } = req.body;

  const pkg = get('packages', { id });
  if (!pkg) {
    return res.status(404).json({ code: 404, message: '包裹不存在', data: null });
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const patch = { updated_at: now };

  if (status) patch.status = status;
  if (shelfLocation !== undefined) patch.shelf_location = shelfLocation;
  if (pickupCode !== undefined) patch.pickup_code = pickupCode;
  if (checkInTime !== undefined) patch.check_in_time = checkInTime;
  if (pickupTime !== undefined) patch.pickup_time = pickupTime;
  if (exceptionReason !== undefined) patch.exception_reason = exceptionReason;

  if (status === 'PICKED_UP' && !pkg.pickup_time) patch.pickup_time = now;
  if (status === 'WAITING_PICKUP' && !pkg.check_in_time) patch.check_in_time = now;

  update('packages', { id }, patch);

  const updated = get('packages', { id });
  res.json({ code: 0, message: 'ok', data: formatPackage(updated) });
});

// POST /api/packages/:id/exception
router.post('/:id/exception', authMiddleware, requireRole('admin', 'courier'), (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const pkg = query('packages', (p) => p.id === id && p.status !== 'PICKED_UP')[0] || null;
  if (!pkg) {
    return res.status(404).json({ code: 404, message: '包裹不存在或已取件', data: null });
  }

  update('packages', { id }, { status: 'EXCEPTION', exception_reason: reason || '' });

  const updated = get('packages', { id });
  res.json({ code: 0, message: 'ok', data: formatPackage(updated) });
});

export default router;
