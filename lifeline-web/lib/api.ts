const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('lifeline_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json();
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
