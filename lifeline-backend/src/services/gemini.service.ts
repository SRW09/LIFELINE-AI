import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

export interface TaskExtraction {
  taskTitle: string;
  deadline: string | null;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  estimatedMins?: number;
  subtasks?: string[];
}

export interface ReengagementMessage {
  message: string;
  subject?: string;
}

// Extract task details from raw text
export async function extractTaskFromText(text: string): Promise<TaskExtraction> {
  try {
    const prompt = `You are a task extraction AI. Extract task information from this text.

Text: "${text}"

Return ONLY valid JSON (no markdown, no backticks, no explanation):
{
  "taskTitle": "clear action-oriented task title",
  "deadline": "ISO 8601 datetime string or null if no deadline found",
  "priority": "CRITICAL|HIGH|MEDIUM|LOW",
  "estimatedMins": number or null,
  "subtasks": ["step 1", "step 2"] or []
}

Priority guide:
- CRITICAL: due within 24h or explicitly urgent
- HIGH: due within 3 days or important
- MEDIUM: due within a week
- LOW: no deadline or far future

Today is: ${new Date().toISOString()}`;

    const result = await model.generateContent(prompt);
    const text_result = result.response.text().trim();
    
    // Clean up response (remove markdown code blocks if present)
    const cleaned = text_result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned);
    
    return {
      taskTitle: parsed.taskTitle || 'Untitled Task',
      deadline: parsed.deadline || null,
      priority: parsed.priority || 'MEDIUM',
      estimatedMins: parsed.estimatedMins || null,
      subtasks: parsed.subtasks || [],
    };
  } catch (error) {
    console.error('[Gemini] Task extraction failed, using fallback:', error);
    return fallbackTaskExtraction(text);
  }
}

// Generate personalized re-engagement message
export async function generateReengagementMessage(params: {
  userName: string;
  taskTitle: string;
  deadline: Date;
  completionPct: number;
  channel: string;
  level: number;
  ignoreCount: number;
  mode: string;
}): Promise<ReengagementMessage> {
  const { userName, taskTitle, deadline, completionPct, channel, level, ignoreCount, mode } = params;
  const timeLeft = getTimeLeft(deadline);
  
  try {
    const channelConstraints = {
      SMS: 'Max 160 characters. Plain text only. End with YES/NO call to action.',
      PUSH: 'Max 100 characters. Start with user name. 1 emoji max.',
      EMAIL: '2-3 sentences. Include a subject line prefixed with SUBJECT:',
      IN_APP: '1-2 sentences. Conversational tone. Include specific next action.',
      WHATSAPP: 'Max 200 characters. Friendly tone. End with call to action.',
    }[channel] || 'Keep it concise and actionable.';

    const prompt = `You are LIFELINE, a firm but compassionate productivity AI coach.

Generate a re-engagement notification:
- User: ${userName}  
- Task: "${taskTitle}"
- Time remaining: ${timeLeft}
- Completion: ${completionPct}%
- Escalation level: ${level}/4
- Times ignored this session: ${ignoreCount}
- Current mode: ${mode}
- Channel: ${channel}

Channel rules: ${channelConstraints}

Tone rules:
- Level 1-2: Encouraging, gentle
- Level 3-4: Urgent but NOT panic-inducing  
- ignoreCount > 2: Use loss-aversion framing (what they'll LOSE, not gain)
- Include ONE specific micro-action they can do RIGHT NOW
- Reference exact time remaining, not vague "soon"

Return ONLY the message text. If EMAIL, start with SUBJECT: line then newline then body.`;

    const result = await model.generateContent(prompt);
    const messageText = result.response.text().trim();

    if (channel === 'EMAIL' && messageText.startsWith('SUBJECT:')) {
      const lines = messageText.split('\n');
      const subject = lines[0].replace('SUBJECT:', '').trim();
      const body = lines.slice(1).join('\n').trim();
      return { message: body, subject };
    }

    return { message: messageText };
  } catch (error) {
    console.error('[Gemini] Message generation failed, using template:', error);
    return fallbackMessage(params);
  }
}

// Evaluate which mode to use (Auto Mode logic)
export async function evaluateAutoMode(params: {
  userId: string;
  tasks: Array<{ deadline: Date; completionPct: number; priority: string }>;
  currentHour: number;
  hasUpcomingCalendarEvent: boolean;
  ignoreRate: number;
}): Promise<'MONK' | 'CALM' | 'HYPER' | 'EMERGENCY'> {
  const { tasks, currentHour, hasUpcomingCalendarEvent, ignoreRate } = params;
  const now = new Date();

  // Rule-based evaluation (matches spec exactly)
  if (hasUpcomingCalendarEvent) return 'MONK';
  
  const emergencyTask = tasks.find(t => {
    const msLeft = t.deadline.getTime() - now.getTime();
    const hoursLeft = msLeft / (1000 * 60 * 60);
    return hoursLeft < 2 && t.completionPct < 50;
  });
  if (emergencyTask) return 'EMERGENCY';

  const hyperTask = tasks.find(t => {
    const msLeft = t.deadline.getTime() - now.getTime();
    const hoursLeft = msLeft / (1000 * 60 * 60);
    return hoursLeft < 6;
  });
  if (hyperTask) return 'HYPER';

  if (ignoreRate > 0.7) return 'HYPER';
  if (currentHour >= 20 || currentHour < 7) return 'CALM';

  return 'CALM';
}

// ── Fallback functions (no API needed) ──────────────────────

function fallbackTaskExtraction(text: string): TaskExtraction {
  const title = text.length > 60 ? text.substring(0, 57) + '...' : text;
  
  // Simple deadline detection
  const deadlinePatterns = [
    /by (monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
    /due (on |by |at )?([\w\s,]+\d{4}|\d{1,2}[\/\-]\d{1,2})/i,
    /at (\d{1,2}(?::\d{2})?\s*(?:am|pm))/i,
    /tomorrow/i,
    /tonight/i,
    /end of day/i,
    /eod/i,
  ];

  let deadline = null;
  const now = new Date();
  
  if (/tomorrow/i.test(text)) {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    d.setHours(17, 0, 0, 0);
    deadline = d.toISOString();
  } else if (/tonight|end of day|eod/i.test(text)) {
    const d = new Date(now);
    d.setHours(23, 59, 0, 0);
    deadline = d.toISOString();
  } else if (/friday/i.test(text)) {
    const d = new Date(now);
    const day = d.getDay();
    d.setDate(d.getDate() + ((5 - day + 7) % 7 || 7));
    d.setHours(17, 0, 0, 0);
    deadline = d.toISOString();
  }

  const priority = /urgent|asap|critical|immediately|now|today/i.test(text) ? 'CRITICAL'
    : /important|high|priority/i.test(text) ? 'HIGH'
    : /low|someday|eventually/i.test(text) ? 'LOW'
    : 'MEDIUM';

  return { taskTitle: title, deadline, priority };
}

function fallbackMessage(params: {
  userName: string;
  taskTitle: string;
  deadline: Date;
  completionPct: number;
  channel: string;
  level: number;
  ignoreCount: number;
}): ReengagementMessage {
  const { userName, taskTitle, level, ignoreCount } = params;
  const timeLeft = getTimeLeft(params.deadline);
  
  const templates = [
    `${userName}, still working on "${taskTitle}"? Just checking in — ${timeLeft} left.`,
    `Hey ${userName}! "${taskTitle}" needs your attention. ${timeLeft} remaining. Just 20 focused minutes can make a difference.`,
    `${userName} — "${taskTitle}" deadline approaching: ${timeLeft}. All channels active. Reply YES to start a focus sprint.`,
    `LIFELINE ALERT: "${taskTitle}" is ${timeLeft} away. This is your final automated reminder before escalation.`,
  ];

  const message = templates[Math.min(level - 1, 3)];
  return { message };
}

function getTimeLeft(deadline: Date): string {
  const ms = deadline.getTime() - Date.now();
  if (ms < 0) return 'OVERDUE';
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins} minutes`;
}

export { getTimeLeft };
