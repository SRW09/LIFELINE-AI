import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from './auth';
import { extractTaskFromText } from '../services/gemini.service';
import { scheduleRemindersForTask } from '../jobs/queue';
import { v4 as uuidv4 } from 'uuid';
import { io } from '../index';

const router = Router();

// GET /api/tasks — get all tasks for user
router.get('/', authenticate, async (req: any, res) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { userId: req.userId },
      include: { reminders: { where: { status: { in: ['PENDING', 'SENT'] } }, take: 3 } },
      orderBy: [
        { status: 'asc' },
        { deadline: 'asc' },
        { aiPriorityScore: 'desc' },
      ],
    });
    return res.json({ tasks });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// POST /api/tasks — create task with AI analysis
router.post('/', authenticate, async (req: any, res) => {
  try {
    const { title, deadline, priority, mode, source, sourceUrl, sourceText, description } = req.body;

    if (!title || !deadline) {
      return res.status(400).json({ error: 'Title and deadline are required' });
    }

    // AI priority scoring (if title given, analyze it)
    let aiPriorityScore = 5.0;
    let aiSubtasks: string[] = [];
    let aiTags: string[] = [];
    
    if (sourceText) {
      try {
        const extracted = await extractTaskFromText(sourceText);
        aiSubtasks = extracted.subtasks || [];
        aiPriorityScore = extracted.priority === 'CRITICAL' ? 9.5
          : extracted.priority === 'HIGH' ? 7.5
          : extracted.priority === 'MEDIUM' ? 5.0 : 2.5;
      } catch (_) {}
    }

    // Tag generation based on keywords
    const titleLower = title.toLowerCase();
    if (/meet|call|sync|standup/i.test(titleLower)) aiTags.push('meeting');
    if (/report|doc|write|draft/i.test(titleLower)) aiTags.push('writing');
    if (/code|build|deploy|fix|bug/i.test(titleLower)) aiTags.push('development');
    if (/review|check|verify|test/i.test(titleLower)) aiTags.push('review');
    if (/email|reply|respond|send/i.test(titleLower)) aiTags.push('communication');

    const task = await prisma.task.create({
      data: {
        id: uuidv4(),
        userId: req.userId,
        title,
        description,
        deadline: new Date(deadline),
        priority: priority || 'MEDIUM',
        status: 'PENDING',
        source: source || 'MANUAL',
        sourceUrl,
        sourceText,
        reminderMode: mode || 'CALM',
        aiPriorityScore,
        aiSubtasks: aiSubtasks.length > 0 ? JSON.stringify(aiSubtasks) : null,
        aiTags: aiTags.length > 0 ? JSON.stringify(aiTags) : null,
      },
    });

    // Schedule reminders asynchronously
    scheduleRemindersForTask(task.id).catch(console.error);

    // Emit real-time update
    io.to(`user:${req.userId}`).emit('task_created', { task });

    // Award points for creating a task
    await prisma.user.update({
      where: { id: req.userId },
      data: { totalPoints: { increment: 10 } },
    });

    return res.status(201).json({ task, message: '✅ Task created & reminders scheduled!' });
  } catch (err) {
    console.error('[Tasks] Create error:', err);
    return res.status(500).json({ error: 'Failed to create task' });
  }
});

// PATCH /api/tasks/:id — update task
router.patch('/:id', authenticate, async (req: any, res) => {
  try {
    const { id } = req.params;
    const { status, completionPct, title, deadline, priority } = req.body;

    const existing = await prisma.task.findFirst({ where: { id, userId: req.userId } });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    const updateData: any = {};
    if (status !== undefined) updateData.status = status;
    if (completionPct !== undefined) updateData.completionPct = completionPct;
    if (title) updateData.title = title;
    if (deadline) updateData.deadline = new Date(deadline);
    if (priority) updateData.priority = priority;

    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
      
      // Award points — double if 2+ hours before deadline
      const hoursBeforeDeadline = (existing.deadline.getTime() - Date.now()) / (1000 * 60 * 60);
      const points = hoursBeforeDeadline >= 2 ? 100 : 50; // 2x bonus for early completion
      
      await prisma.user.update({
        where: { id: req.userId },
        data: {
          totalPoints: { increment: points },
          completionRate: { increment: 0.01 }, // simplified
        },
      });

      // Cancel pending reminders
      await prisma.reminder.updateMany({
        where: { taskId: id, status: 'PENDING' },
        data: { status: 'IGNORED' },
      });
      
      // Update streak
      await updateStreak(req.userId);
    }

    const task = await prisma.task.update({ where: { id }, data: updateData });
    
    // Re-schedule if deadline changed
    if (deadline) {
      scheduleRemindersForTask(id).catch(console.error);
    }

    io.to(`user:${req.userId}`).emit('task_updated', { task });
    
    return res.json({ task });
  } catch (err) {
    console.error('[Tasks] Update error:', err);
    return res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', authenticate, async (req: any, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.task.findFirst({ where: { id, userId: req.userId } });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    await prisma.reminder.deleteMany({ where: { taskId: id } });
    await prisma.task.delete({ where: { id } });
    
    io.to(`user:${req.userId}`).emit('task_deleted', { taskId: id });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete task' });
  }
});

// POST /api/tasks/extract — extract task from text using Gemini
router.post('/extract', authenticate, async (req: any, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Text required' });

    const extracted = await extractTaskFromText(text);
    return res.json({ extracted });
  } catch (err) {
    return res.status(500).json({ error: 'Extraction failed' });
  }
});

async function updateStreak(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;

  const lastActive = user.lastActiveAt;
  const now = new Date();
  const daysDiff = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));

  if (daysDiff <= 1) {
    await prisma.user.update({
      where: { id: userId },
      data: { streak: { increment: daysDiff === 0 ? 0 : 1 }, lastActiveAt: now },
    });
  } else {
    // Streak broken
    await prisma.user.update({
      where: { id: userId },
      data: { streak: 1, lastActiveAt: now },
    });
  }
}

export default router;
