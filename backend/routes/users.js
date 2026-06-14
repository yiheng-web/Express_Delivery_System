import { Router } from 'express';
import { all, get, update } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/users
router.get('/', authMiddleware, requireRole('admin'), (req, res) => {
  const rows = all('users');
  rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
  const items = rows.map((r) => ({
    id: r.id, name: r.name, phone: r.phone,
    role: r.role, verified: !!r.verified,
    creditScore: r.credit_score, createdAt: r.created_at,
  }));
  res.json({ code: 0, message: 'ok', data: { items, total: items.length } });
});

// PATCH /api/users/:id/role
router.patch('/:id/role', authMiddleware, requireRole('admin'), (req, res) => {
  const { role } = req.body;
  if (!['admin', 'student', 'courier'].includes(role)) {
    return res.status(400).json({ code: 400, message: '角色值无效', data: null });
  }

  const user = get('users', { id: req.params.id });
  if (!user) {
    return res.status(404).json({ code: 404, message: '用户不存在', data: null });
  }

  update('users', { id: req.params.id }, {
    role, updated_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  });

  const updated = get('users', { id: req.params.id });
  res.json({
    code: 0, message: 'ok',
    data: {
      id: updated.id, name: updated.name, phone: updated.phone,
      role: updated.role, verified: !!updated.verified, creditScore: updated.credit_score,
    },
  });
});

export default router;
