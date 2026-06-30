import { prisma } from '../lib/prisma';
import { generateReengagementMessage } from '../services/gemini.service';

// Pure in-memory scheduler — no Redis needed for hackathon demo
// Jobs are tracked with setTimeout and a simple map

const scheduledJobs = new Map<string, NodeJS.Timeout>();

export let reminderQueue: null = null; // kept for API compatibility

export async function initQueues() {
  console.log('[Scheduler] Using in-memory scheduler (hackathon mode — no Redis needed)');
  
  // Poll every 30 seconds for any reminders that slipped through
  setInterval(async () => {
    try {
      const now = new Date();
      const pendingReminders = await prisma.reminder.findMany({
        where: { status: 'PENDING', scheduledAt: { lte: now } },
        include: { task: true, user: true },
        take: 5,
      });
      for (const r of pendingReminders) {
        await processSendReminder({ reminderId: r.id });
      }
    } catch (_) { /* silently ignore during startup */ }
  }, 30000);
}

export async function scheduleRemindersForTask(taskId: string) {
  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { user: true },
    });
    if (!task) return;

    // Delete existing pending reminders
    await prisma.reminder.deleteMany({ where: { taskId, status: 'PENDING' } });

    const deadline = new Date(task.deadline);
    const now = new Date();
    const mode = task.reminderMode;

    const schedule = [
      { offsetHrs: -24, channel: 'EMAIL',    level: 1 },
      { offsetHrs: -12, channel: 'PUSH',     level: 1 },
      { offsetHrs: -6,  channel: 'PUSH',     level: 2 },
      { offsetHrs: -3,  channel: 'SMS',      level: 2 },
      { offsetHrs: -2,  channel: 'IN_APP',   level: 3 },
      { offsetHrs: -1,  channel: 'PUSH',     level: 3 },
      { offsetMins: -30, channel: 'SMS',     level: 3 },
      { offsetMins: -15, channel: 'CALL',    level: 4 },
    ];

    const toCreate = [];

    for (const slot of schedule) {
      const scheduledAt = new Date(deadline);
      if ('offsetHrs' in slot) {
        scheduledAt.setHours(scheduledAt.getHours() + slot.offsetHrs);
      } else {
        scheduledAt.setMinutes(scheduledAt.getMinutes() + (slot as any).offsetMins);
      }
      if (scheduledAt <= now) continue;

      // Skip SMS/CALL for MONK/CALM modes
      if (['SMS', 'CALL', 'WHATSAPP'].includes(slot.channel) && ['MONK', 'CALM'].includes(mode)) continue;

      toCreate.push({
        taskId,
        userId: task.userId,
        scheduledAt,
        channel: slot.channel,
        level: slot.level,
        status: 'PENDING',
      });
    }

    if (toCreate.length > 0) {
      await prisma.reminder.createMany({ data: toCreate });
    }

    // Schedule in-memory timeouts for near-future reminders (< 2hr)
    const nearReminders = toCreate.filter(r => {
      const ms = r.scheduledAt.getTime() - Date.now();
      return ms > 0 && ms < 2 * 60 * 60 * 1000;
    });

    for (const r of nearReminders) {
      const delay = r.scheduledAt.getTime() - Date.now();
      const jobKey = `${taskId}-${r.channel}-${r.level}`;
      
      if (scheduledJobs.has(jobKey)) {
        clearTimeout(scheduledJobs.get(jobKey)!);
      }

      const timeout = setTimeout(async () => {
        try {
          const reminder = await prisma.reminder.findFirst({
            where: { taskId, channel: r.channel, level: r.level, status: 'PENDING' },
          });
          if (reminder) await processSendReminder({ reminderId: reminder.id });
        } catch (e) {
          console.error('[Scheduler] Reminder fire error:', e);
        }
        scheduledJobs.delete(jobKey);
      }, delay);

      scheduledJobs.set(jobKey, timeout);
    }

    console.log(`[Scheduler] Scheduled ${toCreate.length} reminders for task "${task.title}"`);
  } catch (error) {
    console.error('[Scheduler] Failed:', error);
  }
}

async function processSendReminder(data: { reminderId: string }) {
  const reminder = await prisma.reminder.findUnique({
    where: { id: data.reminderId },
    include: { task: true, user: true },
  });

  if (!reminder) return;
  if (reminder.task.status === 'COMPLETED') {
    await prisma.reminder.update({ where: { id: reminder.id }, data: { status: 'IGNORED' } });
    return;
  }
  if (reminder.status !== 'PENDING') return;

  // Quiet hours check (skip for EMERGENCY)
  if (reminder.task.reminderMode !== 'EMERGENCY' && isInQuietHours(reminder.user)) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: 'SNOOZED', snoozeUntil: getQuietHoursEnd(reminder.user) },
    });
    return;
  }

  // Generate AI message
  const msg = await generateReengagementMessage({
    userName: reminder.user.name,
    taskTitle: reminder.task.title,
    deadline: reminder.task.deadline,
    completionPct: reminder.task.completionPct,
    channel: reminder.channel,
    level: reminder.level,
    ignoreCount: reminder.snoozeCount,
    mode: reminder.task.reminderMode,
  });

  console.log(`\n[⚡ LIFELINE] Re-engagement L${reminder.level} (${reminder.channel})`);
  console.log(`→ To: ${reminder.user.name} (${reminder.user.email})`);
  console.log(`→ Task: "${reminder.task.title}"`);
  console.log(`→ Message: "${msg.message}"\n`);

  await prisma.reminder.update({
    where: { id: reminder.id },
    data: { status: 'SENT', sentAt: new Date(), message: msg.message },
  });

  // Schedule escalation check (10 min)
  const escalationKey = `escalate-${reminder.id}`;
  const escalationTimeout = setTimeout(async () => {
    try {
      await processCheckResponse({ reminderId: reminder.id });
    } catch (e) {
      console.error('[Scheduler] Escalation error:', e);
    }
    scheduledJobs.delete(escalationKey);
  }, 10 * 60 * 1000);
  
  scheduledJobs.set(escalationKey, escalationTimeout);
}

async function processCheckResponse(data: { reminderId: string }) {
  const reminder = await prisma.reminder.findUnique({ where: { id: data.reminderId } });
  if (!reminder || reminder.status !== 'SENT') return;

  const nextLevel = Math.min(reminder.level + 1, 4);
  await prisma.reminder.update({ where: { id: data.reminderId }, data: { status: 'IGNORED' } });

  if (nextLevel <= 4) {
    const channels: Record<number, string> = { 1: 'PUSH', 2: 'SMS', 3: 'WHATSAPP', 4: 'CALL' };
    const escalated = await prisma.reminder.create({
      data: {
        taskId: reminder.taskId,
        userId: reminder.userId,
        scheduledAt: new Date(Date.now() + 60000),
        channel: channels[nextLevel],
        level: nextLevel,
        status: 'PENDING',
      },
    });

    // Fire escalation in 1 minute
    setTimeout(() => processSendReminder({ reminderId: escalated.id }), 60000);
  }
}

function isInQuietHours(user: { quietHoursStart: string; quietHoursEnd: string }): boolean {
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = user.quietHoursStart.split(':').map(Number);
  const [eh, em] = user.quietHoursEnd.split(':').map(Number);
  const start = sh * 60 + sm, end = eh * 60 + em;
  return start > end ? (cur >= start || cur <= end) : (cur >= start && cur <= end);
}

function getQuietHoursEnd(user: { quietHoursEnd: string }): Date {
  const [h, m] = user.quietHoursEnd.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  if (d < new Date()) d.setDate(d.getDate() + 1);
  return d;
}
