const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('lifeline_token');
}

// Standalone Client-Side Mock Storage Engine for Static Deployments (GitHub Pages)
function getStorage<T>(key: string, defaultVal: T): T {
  if (typeof window === 'undefined') return defaultVal;
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function setStorage<T>(key: string, val: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

async function mockRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body as string) : {};

  // Simulate realistic network latency
  await new Promise(r => setTimeout(r, 120));

  if (path.startsWith('/api/auth/login') || path.startsWith('/api/auth/demo')) {
    const user = getStorage('lifeline_mock_user', {
      id: 'demo-user-123',
      email: body.email || 'sohan@vibe2ship.com',
      name: body.name || 'Sohan',
      timezone: 'Asia/Kolkata',
      streak: 7,
      totalPoints: 2450,
      defaultMode: 'CALM',
      quietHoursStart: '22:00',
      quietHoursEnd: '08:00',
      avgProcrastMins: 14,
      completionRate: 0.84,
      topDistraction: 'youtube.com',
    });
    if (body.name) {
      user.name = body.name;
      setStorage('lifeline_mock_user', user);
    }
    return { token: 'demo-token-lifeline-gh-pages', user } as unknown as T;
  }

  const getTasks = () => {
    const now = Date.now();
    return getStorage<any[]>('lifeline_mock_tasks', [
      {
        id: 'task-demo-1',
        userId: 'demo-user-123',
        title: 'Submit final hackathon project to Coding Ninjas',
        source: 'MANUAL',
        priority: 'CRITICAL',
        status: 'PENDING',
        deadline: new Date(now + 3 * 3600_000).toISOString(),
        completionPct: 65,
        aiPriorityScore: 9.8,
        aiSubtasks: JSON.stringify(['Record demo walkthrough video', 'Verify GitHub repository is public', 'Deploy live dashboard on GitHub Pages']),
        reminderMode: 'HYPER',
        createdAt: new Date(now - 4 * 3600_000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'task-demo-2',
        userId: 'demo-user-123',
        title: 'Review AI Procrastination & Re-engagement metrics',
        source: 'EXTENSION',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        deadline: new Date(now + 18 * 3600_000).toISOString(),
        completionPct: 40,
        aiPriorityScore: 8.5,
        reminderMode: 'CALM',
        createdAt: new Date(now - 12 * 3600_000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'task-demo-3',
        userId: 'demo-user-123',
        title: 'Publish Vibe2Ship showcase post on LinkedIn',
        source: 'MANUAL',
        priority: 'MEDIUM',
        status: 'PENDING',
        deadline: new Date(now + 48 * 3600_000).toISOString(),
        completionPct: 0,
        aiPriorityScore: 6.2,
        reminderMode: 'CALM',
        createdAt: new Date(now - 24 * 3600_000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'task-demo-4',
        userId: 'demo-user-123',
        title: 'Configure adaptive mode intervention rules',
        source: 'MANUAL',
        priority: 'HIGH',
        status: 'COMPLETED',
        deadline: new Date(now - 12 * 3600_000).toISOString(),
        completedAt: new Date(now - 14 * 3600_000).toISOString(),
        completionPct: 100,
        aiPriorityScore: 8.9,
        reminderMode: 'MONK',
        createdAt: new Date(now - 36 * 3600_000).toISOString(),
        updatedAt: new Date(now - 14 * 3600_000).toISOString(),
      }
    ]);
  };

  if (path === '/api/tasks' && method === 'GET') {
    return { tasks: getTasks() } as unknown as T;
  }

  if (path === '/api/tasks' && method === 'POST') {
    const tasks = getTasks();
    const newTask = {
      id: 'task-' + Date.now(),
      userId: 'demo-user-123',
      title: body.title || 'New Task',
      description: body.description,
      source: body.source || 'MANUAL',
      sourceText: body.sourceText,
      priority: body.priority || 'MEDIUM',
      status: 'PENDING',
      deadline: body.deadline || new Date(Date.now() + 24 * 3600_000).toISOString(),
      completionPct: 0,
      aiPriorityScore: Math.round((Math.random() * 2.5 + 7.0) * 10) / 10,
      aiSubtasks: JSON.stringify(['Analyze task complexity with AI', 'Execute primary deliverables']),
      reminderMode: body.mode || 'CALM',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    tasks.unshift(newTask);
    setStorage('lifeline_mock_tasks', tasks);
    return { task: newTask, message: 'Task created successfully with AI Priority Score.' } as unknown as T;
  }

  if (path.startsWith('/api/tasks/extract') && method === 'POST') {
    const text = body.text || '';
    const title = text.length > 55 ? text.substring(0, 52) + '...' : text || 'New AI Task';
    let priority = 'MEDIUM';
    if (/urgent|critical|asap|today|now/i.test(text)) priority = 'CRITICAL';
    else if (/high|important|tomorrow/i.test(text)) priority = 'HIGH';
    else if (/low|someday/i.test(text)) priority = 'LOW';

    let deadline = new Date(Date.now() + 24 * 3600_000).toISOString();
    if (/tomorrow/i.test(text)) deadline = new Date(Date.now() + 24 * 3600_000).toISOString();
    else if (/tonight|eod/i.test(text)) {
      const d = new Date();
      d.setHours(23, 59, 0, 0);
      deadline = d.toISOString();
    }

    return {
      extracted: {
        taskTitle: title,
        deadline,
        priority,
        estimatedMins: 30,
        subtasks: ['Break down primary deliverables', 'Verify task completion criteria'],
      }
    } as unknown as T;
  }

  if (path.startsWith('/api/tasks/') && (method === 'PATCH' || method === 'PUT')) {
    const id = path.split('/')[3];
    const tasks = getTasks();
    const idx = tasks.findIndex(t => t.id === id);
    if (idx !== -1) {
      tasks[idx] = { ...tasks[idx], ...body, updatedAt: new Date().toISOString() };
      if (body.status === 'COMPLETED') {
        tasks[idx].completedAt = new Date().toISOString();
        tasks[idx].completionPct = 100;
      }
      setStorage('lifeline_mock_tasks', tasks);
      return { task: tasks[idx] } as unknown as T;
    }
    return { task: tasks[0] } as unknown as T;
  }

  if (path.startsWith('/api/tasks/') && method === 'DELETE') {
    const id = path.split('/')[3];
    const tasks = getTasks().filter(t => t.id !== id);
    setStorage('lifeline_mock_tasks', tasks);
    return { success: true } as unknown as T;
  }

  if (path === '/api/mode' && method === 'GET') {
    const currentMode = getStorage<string>('lifeline_mock_mode', 'CALM');
    const allModes: Record<string, any> = {
      MONK: { label: 'Monk', notifIntervalMins: 0, siteBlocking: 'Strict', escalation: false },
      CALM: { label: 'Calm', notifIntervalMins: 120, siteBlocking: 'Moderate', escalation: true },
      HYPER: { label: 'Hyper', notifIntervalMins: 30, siteBlocking: 'Strict', escalation: true },
      EMERGENCY: { label: 'Emergency', notifIntervalMins: 5, siteBlocking: 'Lockdown', escalation: true },
      AUTO: { label: 'Auto', notifIntervalMins: 60, siteBlocking: 'Dynamic', escalation: true },
    };
    return { currentMode, config: allModes[currentMode] || allModes.CALM, allModes } as unknown as T;
  }

  if (path === '/api/mode' && method === 'POST') {
    const mode = body.mode;
    setStorage('lifeline_mock_mode', mode);
    return { success: true, newMode: mode, config: { label: mode } } as unknown as T;
  }

  if (path === '/api/mode/auto' && method === 'GET') {
    return {
      recommended: 'HYPER',
      config: { label: 'Hyper' },
      reason: 'AI detected approaching deadline within 6 hours.',
      willSwitch: false,
    } as unknown as T;
  }

  if (path === '/api/analytics' && method === 'GET') {
    const tasks = getTasks();
    const completed = tasks.filter(t => t.status === 'COMPLETED').length;
    const total = tasks.length;
    const completionRate = Math.round((completed / Math.max(total, 1)) * 100) / 100;
    return {
      overview: {
        total,
        completed,
        missed: 0,
        inProgress: tasks.filter(t => t.status === 'IN_PROGRESS').length,
        pending: tasks.filter(t => t.status === 'PENDING').length,
        completionRate,
        productivityScore: 85,
        streak: 7,
        totalPoints: 2450,
        avgProcrastMins: 14,
        topDistraction: 'youtube.com',
      },
      heatmap: { '1-10': 3, '2-14': 5, '3-16': 4, '4-11': 6, '5-15': 7 },
      dailyTrend: [
        { date: 'Mon', completed: 3, created: 4 },
        { date: 'Tue', completed: 5, created: 5 },
        { date: 'Wed', completed: 4, created: 6 },
        { date: 'Thu', completed: 6, created: 6 },
        { date: 'Fri', completed: 7, created: 8 },
        { date: 'Sat', completed: 4, created: 4 },
        { date: 'Sun', completed, created: total },
      ],
      byPriority: { CRITICAL: 1, HIGH: 2, MEDIUM: 1, LOW: 0 },
      reminderStats: { total: 12, acknowledged: 10, ignored: 1, snoozed: 1 },
    } as unknown as T;
  }

  if (path === '/api/users/me' && method === 'GET') {
    const user = getStorage('lifeline_mock_user', {
      id: 'demo-user-123',
      email: 'sohan@vibe2ship.com',
      name: 'Sohan',
      timezone: 'Asia/Kolkata',
      streak: 7,
      totalPoints: 2450,
      defaultMode: 'CALM',
    });
    return { user } as unknown as T;
  }

  if (path === '/api/users/me' && method === 'PATCH') {
    const user = getStorage<any>('lifeline_mock_user', { id: 'demo-user-123', name: 'Sohan' });
    const updated = { ...user, ...body };
    setStorage('lifeline_mock_user', updated);
    return { user: updated } as unknown as T;
  }

  if (path === '/api/reminders' && method === 'GET') {
    const tasks = getTasks();
    const pendingTask = tasks.find(t => t.status !== 'COMPLETED');
    const reminders = pendingTask ? [{
      id: 'rem-demo-1',
      taskId: pendingTask.id,
      task: { title: pendingTask.title, deadline: pendingTask.deadline },
      channel: 'PUSH',
      level: 2,
      status: 'PENDING',
      scheduledAt: new Date().toISOString(),
      message: `Hey Sohan! "${pendingTask.title}" deadline approaching. Let's start a 20-minute focus sprint!`,
      snoozeCount: 0,
    }] : [];
    return { reminders } as unknown as T;
  }

  if (path.startsWith('/api/reminders/') && (path.endsWith('/acknowledge') || path.endsWith('/snooze'))) {
    return { reminder: { id: path.split('/')[3], status: 'ACKNOWLEDGED' } } as unknown as T;
  }

  return {} as unknown as T;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`HTTP ${res.status} or non-JSON response`);
    }

    return await res.json();
  } catch (err) {
    // Gracefully fall back to client-side standalone mock engine when backend is unreachable (e.g. GitHub Pages)
    return mockRequest<T>(path, options);
  }
}

export const api = {
  // Auth
  login: (email: string, name?: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    }),
  
  demoLogin: () =>
    request<{ token: string; user: User }>('/api/auth/demo', { method: 'POST' }),

  // Tasks
  getTasks: () => request<{ tasks: Task[] }>('/api/tasks'),
  
  createTask: (data: CreateTaskInput) =>
    request<{ task: Task; message: string }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  updateTask: (id: string, data: Partial<Task>) =>
    request<{ task: Task }>(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  
  deleteTask: (id: string) =>
    request<{ success: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' }),

  extractTask: (text: string) =>
    request<{ extracted: TaskExtraction }>('/api/tasks/extract', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  // Mode
  getMode: () => request<{ currentMode: Mode; config: ModeConfig; allModes: Record<Mode, ModeConfig> }>('/api/mode'),
  
  setMode: (mode: Mode) =>
    request<{ success: boolean; newMode: Mode; config: ModeConfig }>('/api/mode', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
  
  getAutoMode: () =>
    request<{ recommended: Mode; config: ModeConfig; reason: string; willSwitch: boolean }>('/api/mode/auto'),

  // Analytics
  getAnalytics: () => request<Analytics>('/api/analytics'),

  // User
  getMe: () => request<{ user: User }>('/api/users/me'),
  updateMe: (data: Partial<User>) =>
    request<{ user: User }>('/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Reminders
  getReminders: () => request<{ reminders: Reminder[] }>('/api/reminders'),
  acknowledgeReminder: (id: string) =>
    request<{ reminder: Reminder }>(`/api/reminders/${id}/acknowledge`, { method: 'PATCH' }),
  snoozeReminder: (id: string, minutes?: number) =>
    request<{ reminder: Reminder }>(`/api/reminders/${id}/snooze`, {
      method: 'PATCH',
      body: JSON.stringify({ minutes }),
    }),
};

// Types
export type Mode = 'MONK' | 'CALM' | 'HYPER' | 'EMERGENCY' | 'AUTO';
export type Priority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  timezone: string;
  phoneNumber?: string;
  streak: number;
  totalPoints: number;
  defaultMode: Mode;
  quietHoursStart: string;
  quietHoursEnd: string;
  avgProcrastMins: number;
  completionRate: number;
  topDistraction?: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  source: string;
  sourceUrl?: string;
  priority: Priority;
  status: TaskStatus;
  deadline: string;
  estimatedMins?: number;
  completionPct: number;
  aiPriorityScore?: number;
  aiSubtasks?: string;
  aiTags?: string;
  reminderMode: Mode;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  reminders?: Reminder[];
}

export interface CreateTaskInput {
  title: string;
  deadline: string;
  priority?: Priority;
  mode?: Mode;
  source?: string;
  sourceUrl?: string;
  sourceText?: string;
  description?: string;
}

export interface TaskExtraction {
  taskTitle: string;
  deadline: string | null;
  priority: Priority;
  estimatedMins?: number;
  subtasks?: string[];
}

export interface ModeConfig {
  notifIntervalMins?: number;
  siteBlocking?: string;
  escalation?: boolean;
  callEnabled?: boolean;
  overrideQuiet?: boolean;
  dynamic?: boolean;
  reevalEveryMins?: number;
  label: string;
}

export interface Reminder {
  id: string;
  taskId: string;
  task?: { title: string; deadline: string };
  channel: string;
  level: number;
  status: string;
  scheduledAt: string;
  sentAt?: string;
  message?: string;
  snoozeCount: number;
}

export interface Analytics {
  overview: {
    total: number;
    completed: number;
    missed: number;
    inProgress: number;
    pending: number;
    completionRate: number;
    productivityScore: number;
    streak: number;
    totalPoints: number;
    avgProcrastMins: number;
    topDistraction?: string;
  };
  heatmap: Record<string, number>;
  dailyTrend: Array<{ date: string; completed: number; created: number }>;
  byPriority: { CRITICAL: number; HIGH: number; MEDIUM: number; LOW: number };
  reminderStats: { total: number; acknowledged: number; ignored: number; snoozed: number };
}
