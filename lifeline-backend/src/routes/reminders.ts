import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from './auth';

const router = Router();

router.get('/', authenticate, async (req: any, res) => {
  try {
    const reminders = await prisma.reminder.findMany({
      where: { userId: req.userId },
      include: { task: { select: { title: true, deadline: true } } },
      orderBy: { scheduledAt: 'desc' },
      take: 20,
    });
    return res.json({ reminders });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get reminders' });
  }
});

// Acknowledge reminder (user acted on it)
router.patch('/:id/acknowledge', authenticate, async (req: any, res) => {
  try {
    const reminder = await prisma.reminder.update({
      where: { id: req.params.id },
      data: { status: 'ACKNOWLEDGED', response: 'acknowledged' },
    });
    return res.json({ reminder });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to acknowledge' });
  }
});

// Snooze reminder
router.patch('/:id/snooze', authenticate, async (req: any, res) => {
  try {
    const { minutes = 10 } = req.body;
    const snoozeUntil = new Date(Date.now() + minutes * 60 * 1000);
    const reminder = await prisma.reminder.update({
      where: { id: req.params.id },
      data: { status: 'SNOOZED', snoozeUntil, snoozeCount: { increment: 1 } },
    });
    return res.json({ reminder, snoozeUntil });
  } catch (err) {
    return res.status(500).json({ error: 'Snooze failed' });
  }
});

export default router;
