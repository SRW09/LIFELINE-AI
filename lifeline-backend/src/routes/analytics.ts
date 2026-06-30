import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from './auth';

const router = Router();

// GET /api/analytics — full analytics data for dashboard
router.get('/', authenticate, async (req: any, res) => {
  try {
    const userId = req.userId;
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [allTasks, user, recentReminders] = await Promise.all([
      prisma.task.findMany({
        where: { userId, createdAt: { gte: thirtyDaysAgo } },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.reminder.findMany({
        where: { userId, createdAt: { gte: thirtyDaysAgo } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    // Completion stats
    const total = allTasks.length;
    const completed = allTasks.filter(t => t.status === 'COMPLETED').length;
    const missed = allTasks.filter(t => t.status === 'MISSED').length;
    const inProgress = allTasks.filter(t => t.status === 'IN_PROGRESS').length;
    const pending = allTasks.filter(t => t.status === 'PENDING').length;

    // Procrastination index (avg minutes before first interaction)
    const avgProcrastMins = user?.avgProcrastMins || 34;

    // Productivity heatmap data (hour of day × day of week)
    const heatmap: Record<string, number> = {};
    for (const task of allTasks.filter(t => t.completedAt)) {
      const d = new Date(task.completedAt!);
      const key = `${d.getDay()}-${d.getHours()}`;
      heatmap[key] = (heatmap[key] || 0) + 1;
    }

    // Daily completion trend (last 14 days)
    const dailyTrend = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dayStart = new Date(day.setHours(0, 0, 0, 0));
      const dayEnd = new Date(day.setHours(23, 59, 59, 999));
      
      const dayCompleted = allTasks.filter(t => 
        t.completedAt && t.completedAt >= dayStart && t.completedAt <= dayEnd
      ).length;
      
      const dayCreated = allTasks.filter(t =>
        t.createdAt >= dayStart && t.createdAt <= dayEnd
      ).length;

      dailyTrend.push({
        date: dayStart.toISOString().split('T')[0],
        completed: dayCompleted,
        created: dayCreated,
      });
    }

    // Task breakdown by priority
    const byPriority = {
      CRITICAL: allTasks.filter(t => t.priority === 'CRITICAL').length,
      HIGH: allTasks.filter(t => t.priority === 'HIGH').length,
      MEDIUM: allTasks.filter(t => t.priority === 'MEDIUM').length,
      LOW: allTasks.filter(t => t.priority === 'LOW').length,
    };

    // Reminder response stats
    const reminderStats = {
      total: recentReminders.length,
      acknowledged: recentReminders.filter(r => r.status === 'ACKNOWLEDGED').length,
      ignored: recentReminders.filter(r => r.status === 'IGNORED').length,
      snoozed: recentReminders.filter(r => r.status === 'SNOOZED').length,
    };

    // Top distraction (mock for demo)
    const topDistraction = user?.topDistraction || 'youtube.com';

    // Productivity score (0-100)
    const productivityScore = Math.min(100, Math.round(
      (completed / Math.max(total, 1)) * 60 +
      (user?.streak || 0) * 2 +
      Math.min(20, (user?.totalPoints || 0) / 100)
    ));

    return res.json({
      overview: {
        total,
        completed,
        missed,
        inProgress,
        pending,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        productivityScore,
        streak: user?.streak || 0,
        totalPoints: user?.totalPoints || 0,
        avgProcrastMins,
        topDistraction,
      },
      heatmap,
      dailyTrend,
      byPriority,
      reminderStats,
    });
  } catch (err) {
    console.error('[Analytics] Error:', err);
    return res.status(500).json({ error: 'Analytics failed' });
  }
});

export default router;
