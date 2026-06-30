import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from './auth';

const router = Router();

router.get('/me', authenticate, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true, email: true, name: true, avatarUrl: true,
        timezone: true, phoneNumber: true,
        streak: true, totalPoints: true,
        defaultMode: true, quietHoursStart: true, quietHoursEnd: true,
        avgProcrastMins: true, peakProductHour: true,
        completionRate: true, topDistraction: true,
        createdAt: true,
      },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get user' });
  }
});

router.patch('/me', authenticate, async (req: any, res) => {
  try {
    const { name, phoneNumber, quietHoursStart, quietHoursEnd, timezone } = req.body;
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: { name, phoneNumber, quietHoursStart, quietHoursEnd, timezone },
    });
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: 'Update failed' });
  }
});

export default router;
