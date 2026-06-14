import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { get } from '../db.js';
import { JWT_SECRET, authMiddleware } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ code: 400, message: '参数错误', data: null });
  }

  const user = get('users', { phone });
  if (!user) {
    return res.status(401).json({ code: 401, message: '账号或密码错误', data: null });
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ code: 401, message: '账号或密码错误', data: null });
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

  res.json({
    code: 0,
    message: 'ok',
    data: {
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        verified: !!user.verified,
        creditScore: user.credit_score,
      },
    },
  });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  const user = get('users', { id: req.user.userId });
  if (!user) {
    return res.status(404).json({ code: 404, message: '用户不存在', data: null });
  }
  res.json({
    code: 0,
    message: 'ok',
    data: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      verified: !!user.verified,
      creditScore: user.credit_score,
    },
  });
});

export default router;
