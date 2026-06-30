import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from './auth';
import { evaluateAutoMode } from '../services/gemini.service';
import { io } from '../index';

const router = Router();

const MODE_CONFIG = {
  MONK:      { notifIntervalMins: 0, siteBlocking: 'strict', escalation: false, callEnabled: false, label: 'Deep Focus' },
  CALM:      { notifIntervalMins: 120, siteBlocking: 'moderate', escalation: true, callEnabled: false, label: 'Balanced' },
  HYPER:     { notifIntervalMins: 30, siteBlocking: 'strict', escalation: true, callEnabled: true, label: 'Deadline Crunch' },
  EMERGENCY: { notifIntervalMins: 5, siteBlocking: 'lockdown', escalation: true, callEnabled: true, overrideQuiet: true, label: 'All Hands' },
  AUTO:      { dynamic: true, reevalEveryMins: 15, label: 'AI-Determined' },
};

// GET /api/mode — get current mode
router.get('/', authenticate, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { defaultMode: true },
    });
    
    const mode = user?.defaultMode || 'CALM';
    return res.json({
      currentMode: mode,
      config: MODE_CONFIG[mode as keyof typeof MODE_CONFIG],
      allModes: MODE_CONFIG,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get mode' });
  }
});

// POST /api/mode — switch mode
router.post('/', authenticate, async (req: any, res) => {
  try {
    const { mode } = req.body;
    const validModes = ['MONK', 'CALM', 'HYPER', 'EMERGENCY', 'AUTO'];
    
    if (!validModes.includes(mode)) {
      return res.status(400).json({ error: 'Invalid mode', validModes });
    }

    await prisma.user.update({
      where: { id: req.userId },
      data: { defaultMode: mode },
    });

    const config = MODE_CONFIG[mode as keyof typeof MODE_CONFIG];

    // Emit real-time mode change to extension
    io.to(`user:${req.userId}`).emit('mode_changed', { mode, config });

    return res.json({ success: true, newMode: mode, config });
  } catch (err) {
    return res.status(500).json({ error: 'Mode switch failed' });
  }
});

// GET /api/mode/auto — evaluate what Auto Mode would recommend
router.get('/auto', authenticate, async (req: any, res) => {
  try {
    const tasks = await prisma.task.findMany({
      where: {
        userId: req.userId,
        status: { in: ['PENDING', 'IN_PROGRESS'] },
        deadline: { gte: new Date() },
      },
      orderBy: { deadline: 'asc' },
    });

    const currentHour = new Date().getHours();
    const recommended = await evaluateAutoMode({
      userId: req.userId,
      tasks: tasks.map(t => ({
        deadline: t.deadline,
        completionPct: t.completionPct,
        priority: t.priority,
      })),
      currentHour,
      hasUpcomingCalendarEvent: false, // Would need Google Calendar integration
      ignoreRate: 0.3,
    });

    const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { defaultMode: true } });
    const willSwitch = user?.defaultMode === 'AUTO';
    
    if (willSwitch) {
      // Actually apply the switch
      await prisma.user.update({ where: { id: req.userId }, data: { defaultMode: recommended } });
      io.to(`user:${req.userId}`).emit('mode_changed', { mode: recommended, config: MODE_CONFIG[recommended] });
    }

    return res.json({
      recommended,
      config: MODE_CONFIG[recommended],
      reason: getModeReason(recommended, tasks, currentHour),
      willSwitch,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Auto mode evaluation failed' });
  }
});

function getModeReason(mode: string, tasks: any[], hour: number): string {
  const now = new Date();
  const reasons: Record<string, string> = {
    EMERGENCY: `Task deadline in < 2 hours with < 50% completion`,
    HYPER: `Task deadline within 6 hours — crunch time!`,
    MONK: `Meeting or focus event starting soon`,
    CALM: hour >= 20 ? 'Evening hours — wind down mode' : 'No urgent deadlines — steady workflow',
  };
  return reasons[mode] || 'Based on your current schedule';
}

export default router;
