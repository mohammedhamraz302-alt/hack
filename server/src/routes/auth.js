import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();
const attempts = new Map();
const credentials = z.object({ email: z.string().email(), password: z.string().min(6) });

router.post('/register', async (req, res, next) => {
  try {
    const data = credentials.extend({ name: z.string().min(2) }).parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) return res.status(409).json({ error: { code: 'EMAIL_EXISTS', message: 'Email is already registered', details: null } });
    const user = await prisma.user.create({ data: { name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 10) } });
    const token = jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET || 'bodyverse-dev-secret', { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, goal: user.goal } });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = credentials.parse(req.body);
    const key = req.ip + data.email;
    const count = attempts.get(key) || 0;
    if (count >= 12) return res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many login attempts', details: null } });
    attempts.set(key, count + 1);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', details: null } });
    attempts.delete(key);
    const token = jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET || 'bodyverse-dev-secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, age: user.age, sex: user.sex, heightCm: user.heightCm, weightKg: user.weightKg, goal: user.goal } });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { id: true, name: true, email: true, age: true, sex: true, heightCm: true, weightKg: true, goal: true } });
  if (!user) return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Your session is invalid', details: null } });
  res.json({ user });
});

export default router;
