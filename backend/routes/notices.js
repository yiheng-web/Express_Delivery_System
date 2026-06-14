import { Router } from 'express';
import { all, get, update } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// GET /api/notices/my
router.get('/my', authMiddleware, (req, res) => {
  const rows = all('notices').filter((r) => r.user_id === req.user.userId);
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const items = rows.map((r) => ({
    id: r.id, userId: r.user_id, type: r.type,
    title: r.title, content: r.content,
    read: !!r.read_flag, createdAt: r.created_at,
  }));
  res.json({ code: 0, message: 'ok', data: { items, total: items.length } });
});

// POST /api/notices/:id/read
router.post('/:id/read', authMiddleware, (req, res) => {
  const notice = get('notices', { id: req.params.id });
  if (!notice || notice.user_id !== req.user.userId) {
    return res.status(404).json({ code: 404, message: '通知不存在', data: null });
  }
  update('notices', { id: req.params.id }, { read_flag: 1 });
  res.json({ code: 0, message: 'ok', data: { ...notice, read_flag: 1 } });
});

export default router;
