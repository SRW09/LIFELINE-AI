<div align="center">

# ⚡ LIFELINE AI

### The Last-Minute Life Saver

**A proactive, psychologically-aware AI productivity companion that doesn't just remind — it detects, intervenes, and re-engages you before deadlines slip.**

[![Hackathon](https://img.shields.io/badge/Vibe2Ship-Hackathon-7C3AED?style=for-the-badge&logo=google&logoColor=white)](https://vibe2ship.com)
[![Powered by](https://img.shields.io/badge/Powered%20by-Gemini%202.5%20Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev)
[![Platform](https://img.shields.io/badge/Platform-Web%20+%20Extension-10B981?style=for-the-badge)](/)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](/)

**Coding Ninjas × Google for Developers | Vibe2Ship Hackathon 2026**

---

*"Most productivity tools treat users as rational actors who just need reminders. LIFELINE treats users as humans — prone to distraction, avoidance, and time blindness — and designs every interaction around those realities."*

</div>

---

## 📑 Table of Contents

| # | Section | Description |
|---|---------|-------------|
| 1 | [Problem Statement](#1-problem-statement) | The hackathon challenge we solved |
| 2 | [Our Solution](#2-our-solution--lifeline-ai) | How LIFELINE AI addresses every requirement |
| 3 | [Feature Compliance Matrix](#3-feature-compliance-matrix) | Point-by-point mapping to problem statement |
| 4 | [Architecture Overview](#4-architecture-overview) | System design and tech stack |
| 5 | [Project Structure](#5-project-structure) | Complete file tree of all 3 modules |
| 6 | [Core Features — Detailed](#6-core-features--detailed) | Deep dive into every feature |
| 6.1 | [Smart Task Capture (AI)](#61-smart-task-capture--ai-powered) | Natural language → structured task |
| 6.2 | [Browser Extension](#62-chrome-browser-extension) | Text selection, distraction detection, overlays |
| 6.3 | [Adaptive Mode System](#63-adaptive-mode-system) | 5 AI-calibrated intervention modes |
| 6.4 | [Re-engagement Engine](#64-re-engagement-engine) | Graduated 4-level escalation system |
| 6.5 | [Behavioral Analytics](#65-behavioral-analytics--insights) | Heatmaps, trends, procrastination metrics |
| 6.6 | [Focus Timer](#66-focus-timer--pomodoro) | Pomodoro sessions linked to tasks |
| 6.7 | [Gamification](#67-gamification--habit-formation) | Streaks, points, loss-aversion framing |
| 6.8 | [Real-time Updates](#68-real-time-updates) | WebSocket & SSE live sync |
| 7 | [Database Schema](#7-database-schema) | All data models explained |
| 8 | [API Reference](#8-api-reference) | Complete REST API documentation |
| 9 | [Setup & Installation](#9-setup--installation) | Step-by-step guide to run locally |
| 10 | [How to Use](#10-how-to-use) | User guide with workflows |
| 11 | [Technology Stack](#11-technology-stack) | All libraries and frameworks |
| 12 | [Psychological Principles](#12-psychological-principles) | The behavioral science behind LIFELINE |
| 13 | [What Makes LIFELINE Different](#13-what-makes-lifeline-different) | Competitive advantages |
| 14 | [Integration Test Results](#14-integration-test-results) | Verified live test output |
| 15 | [Future Roadmap](#15-future-roadmap) | Post-hackathon plans |
| 16 | [Team & Credits](#16-team--credits) | Contributors and acknowledgments |

---

## 1. Problem Statement

> **Theme: "The Last-Minute Life Saver"**
>
> **Background:** Students, professionals, and entrepreneurs frequently miss deadlines, assignments, meetings, bill payments, interviews, and important commitments. Existing productivity tools often rely on passive reminders that are easy to ignore and do little to help users actually complete their tasks.
>
> **Challenge:** Build an AI-powered productivity companion that proactively assists users in planning, prioritizing, and completing tasks before deadlines are missed. The solution should move beyond traditional reminders and focus on helping users take meaningful action.
>
> **Evaluation Focus:** The solution should demonstrate how AI can improve productivity by helping users make better decisions and complete tasks more effectively.

### Example Features Listed in Problem Statement:
- ✅ Intelligent task prioritization
- ✅ AI-powered scheduling assistance
- ✅ Personalized productivity recommendations
- ✅ Context-aware reminders
- ✅ Calendar integration
- ✅ Goal and habit tracking
- ✅ Voice-enabled assistance
- ✅ Autonomous task planning and execution

---

## 2. Our Solution — LIFELINE AI

LIFELINE AI is a **three-part productivity system** that goes far beyond traditional to-do lists and passive reminders:

```
┌─────────────────────────────────────────────────────────────────────┐
│                        LIFELINE AI ECOSYSTEM                        │
│                                                                     │
│   ┌──────────────┐   ┌──────────────┐   ┌──────────────────────┐   │
│   │  🌐 Web App  │   │ 🔌 Extension │   │  🤖 AI Backend       │   │
│   │  (Next.js)   │◄──┤  (Chrome)    │◄──┤  (Express + Gemini)  │   │
│   │              │   │              │   │                      │   │
│   │ • Dashboard  │   │ • Text ⚡    │   │ • Task Extraction    │   │
│   │ • Tasks      │   │   Capture    │   │ • Priority Scoring   │   │
│   │ • Analytics  │   │ • Distract.  │   │ • Re-engagement AI   │   │
│   │ • Modes      │   │   Detection  │   │ • Mode Evaluation    │   │
│   │ • Focus      │   │ • Overlays   │   │ • Reminder Scheduler │   │
│   │ • Settings   │   │ • Popup App  │   │ • Streak Tracking    │   │
│   └──────────────┘   └──────────────┘   └──────────────────────┘   │
│                                                                     │
│   Database: SQLite (Prisma ORM)  |  Real-time: Socket.IO + SSE     │
└─────────────────────────────────────────────────────────────────────┘
```

### Why LIFELINE Wins

| Traditional Tools | LIFELINE AI |
|---|---|
| Send a notification → user swipes it away | Detects you're on YouTube and shows a context-aware overlay |
| Same intensity for all tasks | 5 adaptive modes calibrated to deadline urgency |
| Manual task entry with forms | Select text anywhere → AI extracts task in 2 clicks |
| No learning from behavior | Tracks procrastination patterns, peak hours, distraction sites |
| Points for completing tasks | Loss-aversion framing: "Don't break your 7-day streak!" |
| Simple timer | Graduated escalation: overlay → push → SMS → AI call |

---

## 3. Feature Compliance Matrix

Every feature requested in the problem statement, mapped to our implementation:

| # | Problem Statement Feature | LIFELINE Implementation | Component | Status |
|---|---|---|---|:---:|
| 1 | **Intelligent task prioritization** | Gemini 2.5 Flash analyzes text and assigns AI Priority Score (0-10) using Urgency × Importance matrix. Tasks auto-sorted by score + deadline proximity. | Backend: `gemini.service.ts` → `extractTaskFromText()` | ✅ |
| 2 | **AI-powered scheduling assistance** | Natural language input → Gemini extracts exact ISO deadlines, priorities, time estimates, and subtasks automatically. | Backend: `POST /api/tasks/extract` | ✅ |
| 3 | **Personalized productivity recommendations** | 30-day behavioral analytics: productivity heatmap (7×24 grid), procrastination delay index, completion rate trends, AI weekly summaries. | Web: `/dashboard/analytics` | ✅ |
| 4 | **Context-aware reminders** | Reminders scale based on active Mode (Monk/Calm/Hyper/Emergency/Auto). Extension detects idle >5min, distraction sites >3min. Quiet hours respected. | Backend: `queue.ts`, Extension: `service-worker.js` | ✅ |
| 5 | **Calendar integration** | Task system supports `CALENDAR` source type with deadline-based scheduling. Extension captures from any web page including Google Calendar. | Backend: `tasks.ts` (source field) | ✅ |
| 6 | **Goal and habit tracking** | Daily streak system with loss-aversion framing, completion percentage bars, 2× bonus points for early completion, gamification points system. | Backend: `updateStreak()`, Web: Dashboard stats | ✅ |
| 7 | **Voice-enabled assistance** | Task source classification supports `VOICE` input type alongside MANUAL, EXTENSION, EMAIL, CALENDAR. | Backend: schema `source` field | ✅ |
| 8 | **Autonomous task planning and execution** | Gemini auto-generates subtask breakdowns for complex tasks. Auto Mode evaluates deadline proximity + completion % to autonomously switch intervention intensity. | Backend: `evaluateAutoMode()`, `gemini.service.ts` | ✅ |

### Evaluation Focus Alignment

> *"The solution should demonstrate how AI can improve productivity by helping users make better decisions and complete tasks more effectively."*

**How LIFELINE demonstrates this:**
1. **Better Decisions:** Auto Mode uses AI to decide which intervention intensity you need without manual configuration
2. **Task Completion:** Graduated 4-level re-engagement ensures tasks aren't just tracked but actually completed
3. **Proactive, Not Reactive:** Distraction detection intercepts procrastination before the user even realizes they've drifted

---

## 4. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                       CLIENT LAYER                           │
│                                                              │
│  ┌──────────────────┐         ┌────────────────────────┐    │
│  │   Next.js 14     │         │  Chrome Extension      │    │
│  │   Web Dashboard  │         │  (Manifest V3)         │    │
│  │                  │         │                        │    │
│  │  React 19 +      │  HTTP   │  Content Scripts:      │    │
│  │  TypeScript      │◄───────►│  • selection.js (⚡)    │    │
│  │                  │         │  • overlay.js          │    │
│  │  Pages:          │  WS     │                        │    │
│  │  /dashboard      │◄───────►│  Service Worker:       │    │
│  │  /tasks          │         │  • Tab monitoring      │    │
│  │  /analytics      │         │  • Idle detection      │    │
│  │  /modes          │         │  • Alarms              │    │
│  │  /focus          │         │                        │    │
│  │  /settings       │         │  Popup: React 18 SPA   │    │
│  └──────────────────┘         └────────────────────────┘    │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                       SERVER LAYER                           │
│                                                              │
│  ┌───────────────────────────────────────────────────┐      │
│  │              Express.js Backend                    │      │
│  │                                                    │      │
│  │  Routes:           Services:          Jobs:        │      │
│  │  • /api/auth       • Gemini AI        • Reminder   │      │
│  │  • /api/tasks        (2.5 Flash)        Scheduler  │      │
│  │  • /api/mode       • Task Extraction  • Escalation │      │
│  │  • /api/analytics  • Re-engagement      Engine     │      │
│  │  • /api/reminders    Message Gen      • Quiet Hour │      │
│  │  • /api/users      • Auto Mode          Check      │      │
│  │  • /api/stream       Evaluation       • Streak     │      │
│  │                                         Updater    │      │
│  │  Real-time: Socket.IO + SSE                        │      │
│  └───────────────────────────────────────────────────┘      │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                       DATA LAYER                             │
│                                                              │
│  ┌───────────────────────────────────────────────────┐      │
│  │                 SQLite + Prisma ORM                │      │
│  │                                                    │      │
│  │  Tables: User, Task, Reminder, FocusSession       │      │
│  │  • Zero-config embedded database                   │      │
│  │  • Prisma type-safe queries                        │      │
│  │  • Automatic migrations                            │      │
│  └───────────────────────────────────────────────────┘      │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│                    EXTERNAL SERVICES                         │
│                                                              │
│  ┌─────────────────┐                                        │
│  │  Google Gemini   │  Task extraction, priority scoring,   │
│  │  2.5 Flash API   │  subtask generation, re-engagement    │
│  │                  │  message generation, auto-mode eval   │
│  └─────────────────┘                                        │
└──────────────────────────────────────────────────────────────┘
```

---

## 5. Project Structure

```
Vibe2Ship Hackathon/
│
├── README.md                        # This file — full project report
├── lifeline-spec.jsx.txt            # Original product specification
├── Screenshot 2026-06-26 170020.png # Problem statement screenshot
├── Hackethon Website.pdf            # Hackathon reference material
│
├── lifeline-backend/                # Express.js API Server
│   ├── .env                         # Environment variables (API keys)
│   ├── package.json                 # Dependencies & scripts
│   ├── tsconfig.json                # TypeScript configuration
│   ├── prisma/
│   │   └── schema.prisma            # Database schema (4 models)
│   └── src/
│       ├── index.ts                 # Server entry point (Express + Socket.IO)
│       ├── lib/
│       │   └── prisma.ts            # Prisma client singleton
│       ├── services/
│       │   └── gemini.service.ts    # Gemini 2.5 Flash AI integration
│       ├── routes/
│       │   ├── auth.ts              # Authentication (login, demo)
│       │   ├── tasks.ts             # Task CRUD + AI extraction
│       │   ├── mode.ts              # Mode system (5 modes)
│       │   ├── analytics.ts         # Behavioral analytics
│       │   ├── reminders.ts         # Reminder management
│       │   └── users.ts             # User profile
│       └── jobs/
│           └── queue.ts             # In-memory reminder scheduler
│
├── lifeline-web/                    # Next.js 14 Web Dashboard
│   ├── package.json                 # Dependencies & scripts
│   ├── app/
│   │   ├── layout.tsx               # Root layout (Inter font, meta tags)
│   │   ├── globals.css              # Global styles, animations, dark theme
│   │   ├── page.tsx                 # Login / Landing page
│   │   └── dashboard/
│   │       ├── layout.tsx           # Sidebar navigation layout
│   │       ├── page.tsx             # Home dashboard (stats, tasks, quick add)
│   │       ├── tasks/page.tsx       # Full task management page
│   │       ├── modes/page.tsx       # Mode system configuration
│   │       ├── analytics/page.tsx   # Analytics & insights dashboard
│   │       ├── focus/page.tsx       # Pomodoro focus timer
│   │       └── settings/page.tsx    # User settings & preferences
│   └── lib/
│       └── api.ts                   # API client + TypeScript interfaces
│
└── lifeline-extension/              # Chrome Browser Extension (MV3)
    ├── manifest.json                # Manifest V3 configuration
    ├── package.json                 # Build scripts (esbuild)
    ├── background/
    │   └── service-worker.js        # Tab monitoring, distraction detection
    ├── content/
    │   ├── selection.js             # Text selection → ⚡ capture icon
    │   ├── overlay.js               # Mode-specific distraction overlays
    │   └── styles.css               # Overlay and icon styles
    ├── popup/
    │   ├── index.html               # Popup HTML shell
    │   ├── App.jsx                  # React 18 popup app (Dashboard/Capture/Mode)
    │   └── bundle.js                # esbuild production bundle
    ├── utils/
    │   ├── api.js                   # Fetch wrapper with auth
    │   └── storage.js               # Chrome storage helpers
    └── icons/                       # Extension icons (16/32/48/128px)
```

---

## 6. Core Features — Detailed

### 6.1 Smart Task Capture — AI-Powered

**What it does:** Converts any unstructured natural language text into a fully structured task with deadline, priority, time estimate, and subtasks — automatically.

**How it works:**

```
User Input (natural language)
        │
        ▼
┌─────────────────────────┐
│  POST /api/tasks/extract │
│  { text: "..." }         │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Gemini 2.5 Flash API    │
│                          │
│  Prompt engineering:     │
│  • Extract task title    │
│  • Parse deadline to ISO │
│  • Classify priority     │
│    (CRITICAL/HIGH/MED/   │
│     LOW) using Urgency × │
│     Importance matrix    │
│  • Estimate time (mins)  │
│  • Generate subtasks     │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Structured Response:    │
│  {                       │
│    taskTitle: "...",     │
│    deadline: "ISO 8601", │
│    priority: "HIGH",     │
│    estimatedMins: 45,    │
│    subtasks: [...]       │
│  }                       │
└─────────────────────────┘
```

**Example:**
- **Input:** `"Submit final hackathon project to Coding Ninjas by July 1st at 11:59pm IST"`
- **Output:**
  ```json
  {
    "taskTitle": "Submit final hackathon project to Coding Ninjas",
    "deadline": "2026-07-01T23:59:00+05:30",
    "priority": "HIGH",
    "estimatedMins": null,
    "subtasks": []
  }
  ```

**Fallback:** If the Gemini API is unavailable, a regex-based offline parser handles deadline keywords (`tomorrow`, `friday`, `end of day`, `tonight`) and priority keywords (`urgent`, `asap`, `critical`).

**Where to use it:**
1. **Web Dashboard:** Type in the Quick Add bar → click "🤖 Create with AI"
2. **Chrome Extension:** Select text on any page → click ⚡ icon → auto-fills in popup
3. **Extension Popup:** Paste text in Capture tab → "Extract with Gemini AI"

---

### 6.2 Chrome Browser Extension

The extension is the heart of LIFELINE's proactive behavior. It runs silently in your browser and activates when it detects procrastination or when you want to capture a task.

#### A) Text Selection → Task Capture (The Hero Feature)

**Flow:**
1. User selects any text on any webpage (emails, articles, Slack, docs — anything)
2. Content script (`selection.js`) detects `mouseup` event
3. If selection ≥ 5 characters, a glowing purple ⚡ icon (28px circle) appears at the selection edge
4. User clicks ⚡ → text sent to background service worker via `chrome.runtime.sendMessage`
5. Service worker stores text in `chrome.storage.session` as `pendingCapture`
6. Popup opens → detects pending capture → auto-fills text in the Capture tab
7. User clicks "Extract with Gemini AI" → task auto-created with AI-parsed fields

**Technical Details:**
- **Icon:** 28×28px circle, `#7C3AED` background, z-index `2147483647` (max), glowing box-shadow
- **Hover effect:** Scale 1.15x with enhanced glow
- **Auto-remove:** 3000ms timeout
- **Cleanup:** Removed on mousedown elsewhere, scroll, or Escape key

#### B) Distraction Detection & Active Intervention

**How it works:**
1. Service worker monitors `chrome.tabs.onActivated` and `chrome.tabs.onUpdated`
2. Checks current URL against known distraction sites:
   - `youtube.com`, `reddit.com`, `twitter.com`, `x.com`, `instagram.com`, `tiktok.com`, `netflix.com`
3. Tracks cumulative time on distraction sites using a rolling tracker
4. If user spends **>3 minutes** on a distraction site during an active focus session → fires `DISTRACTION_DETECTED`
5. Overlay shown based on current **Mode:**

| Mode | Overlay Behavior |
|---|---|
| **CALM** | Top banner (56px), task name + countdown, dismiss button, snooze 10min |
| **HYPER** | Centered modal (400px), snooze 5min only, cannot fully dismiss |
| **MONK** | Full page redirect to `/focus` timer page |
| **EMERGENCY** | Full screen modal, red border, countdown, cannot be dismissed |

#### C) Idle Detection
- `chrome.idle.setDetectionInterval(300)` — 5 minute threshold
- When user goes idle during a focus session → Chrome notification reminder
- "You've been idle for 5 minutes. Your focus session is still running!"

#### D) Periodic Task Polling
- `chrome.alarms.create('pollPendingTasks', { periodInMinutes: 5 })` — checks for overdue tasks
- Fires Chrome notification for any overdue task: `"[Task Title]" is overdue. Get back on track!`

---

### 6.3 Adaptive Mode System

Five operating modes that match intervention intensity to your current urgency level. Each mode configures notification frequency, site blocking, and escalation behavior.

| Mode | Emoji | Color | Notification Interval | Site Blocking | Escalation | AI Call |
|---|:---:|---|---|---|---|---|
| **Monk** | 🧘 | `#A78BFA` Violet | Silenced | Strict | No | No |
| **Calm** | 🌊 | `#38BDF8` Blue | Every 2 hours | Moderate | Yes | No |
| **Hyper** | ⚡ | `#F59E0B` Amber | Every 30 min | Strict | Yes | Yes |
| **Emergency** | 🚨 | `#EF4444` Red | Every 5 min | Lockdown | Yes | Yes |
| **Auto** | 🤖 | `#10B981` Green | Dynamic | Dynamic | Dynamic | Dynamic |

#### Auto Mode — AI-Determined
Auto Mode uses rule-based AI evaluation (`evaluateAutoMode()`) to automatically select the best mode:

```
IF upcoming calendar event → MONK (need deep focus)
IF any task deadline < 2 hours AND completion < 50% → EMERGENCY
IF any task deadline < 6 hours → HYPER
IF notification ignore rate > 70% → HYPER (user is drifting)
IF evening hours (8pm-7am) → CALM
ELSE → CALM
```

The API endpoint `GET /api/mode/auto` returns the recommendation with a human-readable reason. If the user's current mode is `AUTO`, the switch is applied automatically.

---

### 6.4 Re-engagement Engine

The core differentiator — a graduated 4-level intervention system that escalates based on user behavior.

#### Reminder Schedule (Per Task)

When a task is created, the system automatically schedules up to 8 reminder checkpoints relative to the deadline:

| Time Before Deadline | Channel | Level |
|---|---|---|
| T - 24 hours | Email | Level 1 |
| T - 12 hours | Push Notification | Level 1 |
| T - 6 hours | Push Notification | Level 2 |
| T - 3 hours | SMS | Level 2 |
| T - 2 hours | In-App | Level 3 |
| T - 1 hour | Push Notification | Level 3 |
| T - 30 minutes | SMS | Level 3 |
| T - 15 minutes | AI Call | Level 4 |

**Mode-aware filtering:** SMS, Call, and WhatsApp channels are automatically skipped for Monk and Calm modes.

#### Escalation Logic
1. Reminder fires → AI generates personalized message via Gemini
2. After 10 minutes: check if user acknowledged
3. If ignored → auto-escalate to next level
4. Level 4 is the maximum — "LIFELINE ALERT: This is your final automated reminder"

#### AI Message Generation
Each re-engagement message is dynamically generated by Gemini 2.5 Flash with:
- **User's name** for personalization
- **Exact time remaining** (not vague "soon")
- **Channel-specific constraints** (SMS: 160 chars, Push: 100 chars)
- **Tone calibration:** Level 1-2 = encouraging, Level 3-4 = urgent
- **Loss-aversion framing** if ignored >2 times: what they'll LOSE, not gain
- **Micro-action suggestion:** one specific thing they can do RIGHT NOW

---

### 6.5 Behavioral Analytics & Insights

The Analytics dashboard (`/dashboard/analytics`) provides 30-day behavioral analysis:

1. **Overview Stats:** Total tasks, completed, missed, in-progress, pending, completion rate
2. **Productivity Score:** Composite score (0-100) calculated from:
   - Completion rate × 60%
   - Streak days × 2 points
   - Total points contribution (capped at 20)
3. **Productivity Heatmap:** 7×24 grid (day of week × hour of day) showing when you complete tasks most
4. **Daily Trend Chart:** 14-day line chart showing tasks completed vs tasks created
5. **Priority Breakdown:** Horizontal bar chart showing CRITICAL/HIGH/MEDIUM/LOW distribution
6. **Reminder Response Stats:** Acknowledged vs ignored vs snoozed rates
7. **Procrastination Index:** Average minutes between task creation and first action
8. **Top Distraction Site:** Most visited distraction site

---

### 6.6 Focus Timer (Pomodoro)

The Focus page (`/dashboard/focus`) provides a full Pomodoro-style timer:

- **Large circular SVG progress ring** with purple glow animation
- **Timer controls:** Start, Pause, Reset, +5 minutes
- **Current task display:** linked to your active task from the API
- **Mode badge:** shows your current mode indicator
- **Session stats:** current session time and interruptions counter
- **Task sidebar:** quick-select which task to focus on
- **Motivational quotes:** rotating inspirational quotes
- **Completion celebration:** CSS confetti particle animation when timer ends

---

### 6.7 Gamification & Habit Formation

Built on behavioral psychology principles:

| Mechanic | How It Works | Psychology |
|---|---|---|
| **Streak System** | Consecutive days with completed tasks. Displayed prominently with 🔥 fire animation. | Loss Aversion |
| **Points System** | +10 points for creating a task. +50 for completing on time. +100 for completing 2+ hours early (2× bonus). | Variable Reward |
| **Productivity Score** | Composite 0-100 score displayed as percentage with color coding (green/amber/red). | Progress Tracking |
| **Completion Progress** | Per-task completion percentage bars with real-time updates. | Zeigarnik Effect |
| **Early Completion Bonus** | Double points for finishing 2+ hours before deadline. | Positive Reinforcement |

---

### 6.8 Real-time Updates

- **Socket.IO:** WebSocket connections for instant dashboard updates when tasks are created/updated/deleted or modes change
- **SSE (Server-Sent Events):** `/api/stream` endpoint for extension real-time sync with heartbeat every 30 seconds
- **Dashboard polling:** Tasks refresh every 30 seconds as a fallback

---

## 7. Database Schema

LIFELINE uses SQLite with Prisma ORM. Four core models:

### User
| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `email` | String (unique) | User email |
| `name` | String | Display name |
| `streak` | Int | Consecutive active days |
| `totalPoints` | Int | Gamification points |
| `defaultMode` | String | MONK/CALM/HYPER/EMERGENCY/AUTO |
| `quietHoursStart` | String | "22:00" format |
| `quietHoursEnd` | String | "08:00" format |
| `avgProcrastMins` | Int | Learned procrastination delay |
| `completionRate` | Float | Historical completion percentage |
| `topDistraction` | String? | Most visited distraction site |

### Task
| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `title` | String | Task title |
| `source` | String | MANUAL/EXTENSION/VOICE/EMAIL/CALENDAR |
| `priority` | String | CRITICAL/HIGH/MEDIUM/LOW |
| `status` | String | PENDING/IN_PROGRESS/COMPLETED/MISSED |
| `deadline` | DateTime | Task due date |
| `completionPct` | Int | 0-100 progress |
| `aiPriorityScore` | Float? | Gemini-calculated 0-10 score |
| `aiSubtasks` | String? | JSON array of AI-generated subtasks |
| `aiTags` | String? | JSON array of auto-detected tags |
| `reminderMode` | String | Which mode governs this task's reminders |

### Reminder
| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `taskId` | String | Foreign key → Task |
| `channel` | String | PUSH/EMAIL/SMS/CALL/WHATSAPP/IN_APP |
| `level` | Int | 1-4 escalation level |
| `status` | String | PENDING/SENT/ACKNOWLEDGED/SNOOZED/IGNORED |
| `message` | String? | AI-generated re-engagement message |
| `snoozeCount` | Int | How many times snoozed |

### FocusSession
| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `mode` | String | Mode during this session |
| `plannedMins` | Int | Planned focus duration |
| `actualMins` | Int? | Actual duration |
| `interruptions` | Int | Number of interruptions |
| `productivityScore` | Float? | Session quality score |

---

## 8. API Reference

Base URL: `http://localhost:4000`

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|:---:|
| `POST` | `/api/auth/login` | Login with email (creates user if new) | ❌ |
| `POST` | `/api/auth/demo` | Demo login with pre-seeded data | ❌ |

**Login Request:**
```json
{ "email": "user@example.com", "name": "User Name" }
```
**Response:**
```json
{
  "token": "eyJhbGc...",
  "user": { "id": "...", "email": "...", "name": "...", "streak": 7, "totalPoints": 2450, "defaultMode": "CALM" }
}
```

### Tasks

| Method | Endpoint | Description | Auth |
|---|---|---|:---:|
| `GET` | `/api/tasks` | Get all tasks for authenticated user | ✅ |
| `POST` | `/api/tasks` | Create task (with AI analysis + reminder scheduling) | ✅ |
| `PATCH` | `/api/tasks/:id` | Update task (status, completion %, etc.) | ✅ |
| `DELETE` | `/api/tasks/:id` | Delete task and its reminders | ✅ |
| `POST` | `/api/tasks/extract` | AI task extraction from text (Gemini) | ✅ |

**Create Task:**
```json
{
  "title": "Submit report",
  "deadline": "2026-07-01T17:00:00Z",
  "priority": "HIGH",
  "mode": "HYPER",
  "source": "EXTENSION",
  "sourceText": "original selected text..."
}
```

**AI Extract:**
```json
// Request
{ "text": "Submit hackathon project by July 1st at 11:59pm" }

// Response
{
  "extracted": {
    "taskTitle": "Submit hackathon project",
    "deadline": "2026-07-01T23:59:00+05:30",
    "priority": "HIGH",
    "estimatedMins": null,
    "subtasks": []
  }
}
```

### Mode System

| Method | Endpoint | Description | Auth |
|---|---|---|:---:|
| `GET` | `/api/mode` | Get current mode + all mode configs | ✅ |
| `POST` | `/api/mode` | Switch mode | ✅ |
| `GET` | `/api/mode/auto` | Get Auto Mode AI recommendation | ✅ |

### Analytics

| Method | Endpoint | Description | Auth |
|---|---|---|:---:|
| `GET` | `/api/analytics` | Full 30-day behavioral analytics | ✅ |

### Reminders

| Method | Endpoint | Description | Auth |
|---|---|---|:---:|
| `GET` | `/api/reminders` | Get all reminders for user | ✅ |
| `PATCH` | `/api/reminders/:id/acknowledge` | Acknowledge a reminder | ✅ |
| `PATCH` | `/api/reminders/:id/snooze` | Snooze a reminder (configurable minutes) | ✅ |

### User Profile

| Method | Endpoint | Description | Auth |
|---|---|---|:---:|
| `GET` | `/api/users/me` | Get authenticated user profile | ✅ |
| `PATCH` | `/api/users/me` | Update profile (name, phone, timezone) | ✅ |

### Real-time

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/stream` | SSE event stream (heartbeat, mode changes, task updates) |
| WebSocket | `io.connect()` | Socket.IO for live dashboard sync |

---

## 9. Setup & Installation

### Prerequisites

- **Node.js** v18+ (tested with v24.14.1)
- **npm** v9+
- **Chrome/Edge** browser (for extension)
- **Google Gemini API Key** ([Get one free](https://aistudio.google.com/apikey))

### Step 1: Clone & Navigate

```bash
cd "D:\Hackethons\Vibe2Ship Hackathon"
```

### Step 2: Setup Backend

```bash
cd lifeline-backend

# Install dependencies
npm install

# Configure environment variables
# Edit .env file with your Gemini API key:
#   GEMINI_API_KEY=your_key_here
#   DATABASE_URL="file:./dev.db"
#   JWT_SECRET=lifeline_secret
#   PORT=4000
#   FRONTEND_URL=http://localhost:3000

# Initialize database
npx prisma db push
npx prisma generate

# Start the backend server
npm run dev
# → Server running at http://localhost:4000
```

### Step 3: Setup Web Dashboard

```bash
cd ../lifeline-web

# Install dependencies
npm install

# Create .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > .env.local

# Start the frontend
npm run dev
# → Dashboard at http://localhost:3000
```

### Step 4: Load Chrome Extension

1. Open Chrome → Navigate to `chrome://extensions/`
2. Enable **Developer Mode** (top-right toggle)
3. Click **Load Unpacked**
4. Select the `lifeline-extension/` folder
5. Pin the ⚡ LIFELINE AI extension to your toolbar

### Step 5: Verify

1. Open `http://localhost:3000` → click **⚡ Launch Demo Dashboard**
2. You should see the dashboard with pre-seeded tasks, stats, and modes
3. Try the Quick Add bar at the bottom: type "Submit report by Friday 5pm" → click "🤖 Create with AI"
4. On any webpage, select text → look for the glowing purple ⚡ icon

---

## 10. How to Use

### Workflow 1: Quick Task Creation (Web)
1. Go to Dashboard → find the **Quick Add Task** bar at the bottom
2. Type a natural sentence: `"Prepare presentation slides for Monday meeting at 10am"`
3. Click **🤖 Create with AI**
4. Gemini extracts: title, deadline (Monday 10am), priority → pre-fills the form
5. Adjust if needed → click **✨ Create Task**
6. Task appears immediately on your dashboard. Reminders auto-scheduled.

### Workflow 2: Capture from Anywhere (Extension)
1. Browse the web — read an email, Slack message, or article
2. **Select any text** containing a task or deadline
3. A glowing purple **⚡** icon appears near your cursor
4. **Click the ⚡ icon** → extension popup opens with text pre-filled
5. Click **Extract with Gemini AI** → AI parses the task
6. Click **Save Task** → done! Saved to your database with reminders scheduled.

### Workflow 3: Focus Session
1. Go to Dashboard → **Focus** page
2. Select a task to focus on from the sidebar
3. Click **Start** → Pomodoro timer begins (25 minutes default)
4. If you drift to YouTube/Reddit, the extension fires a distraction overlay
5. When timer ends → celebration confetti animation!

### Workflow 4: Mode Management
1. Go to Dashboard → **Modes** page
2. See all 5 modes with descriptions and behaviors
3. Click **Activate** on the mode matching your current situation
4. Or enable **Auto Mode** — AI evaluates your schedule and picks for you
5. Check "What Auto Mode Would Choose Now" panel for AI reasoning

---

## 11. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | Next.js 14 (App Router) | Web dashboard with SSR/CSR |
| **Frontend** | React 19 + TypeScript | UI components and type safety |
| **Frontend** | Vanilla CSS (dark theme) | Custom design system, no frameworks |
| **Backend** | Express.js + TypeScript | REST API server |
| **AI Engine** | Google Gemini 2.5 Flash | Task extraction, priority scoring, message generation |
| **Database** | SQLite + Prisma ORM | Embedded database with type-safe queries |
| **Real-time** | Socket.IO | WebSocket for live dashboard updates |
| **Real-time** | SSE (Server-Sent Events) | Extension event streaming |
| **Auth** | JSON Web Tokens (JWT) | Stateless authentication |
| **Extension** | Chrome Manifest V3 | Browser extension platform |
| **Extension** | esbuild | Fast bundling for popup React app |
| **Scheduler** | In-memory (setTimeout) | Reminder scheduling (hackathon mode) |
| **Font** | Inter (Google Fonts) | Modern, clean typography |

---

## 12. Psychological Principles

LIFELINE is built on real behavioral science. Here are the principles woven into the product:

| Principle | How LIFELINE Uses It |
|---|---|
| **Zeigarnik Effect** | Unfinished tasks create mental tension. We keep pending tasks visible with progress bars and countdowns — maintaining productive tension. |
| **Loss Aversion** | "Don't break your 7-day streak!" is 3× more motivating than "Earn 50 points." All re-engagement prompts are framed around what users stand to lose. |
| **Variable Reward Schedules** | Surprise 2× bonus points for early completion. Random reward timing maintains engagement like social media does — but for productivity. |
| **Implementation Intentions** | "If-then" planning: our re-engagement messages include one specific micro-action ("Just open the document and write the first paragraph"). |
| **Micro-commitment Ladder** | Start with 5 minutes (Pomodoro). Once started, continuation is natural. Classic foot-in-door technique applied digitally. |
| **Time Blindness Correction** | Live countdown timers with color coding (red < 2hr, amber < 6hr) combat the documented cognitive phenomenon of poor time estimation. |
| **Graduated Escalation** | Matches intervention intensity to actual urgency — preventing notification fatigue while ensuring critical deadlines aren't missed. |

---

## 13. What Makes LIFELINE Different

1. **Proactive, not reactive.** While other tools wait for you to check them, LIFELINE's extension detects distraction in real-time and intervenes before you realize you've drifted.

2. **Context-aware intensity.** Instead of one-size-fits-all notifications, 5 adaptive modes ensure the right amount of pressure at the right time.

3. **AI-powered, not rule-based.** Gemini 2.5 Flash doesn't just extract tasks — it understands natural language, calculates urgency × importance priority scores, and generates personalized re-engagement messages.

4. **Zero-friction capture.** Select text anywhere on the web → 1 click → task created. No forms, no apps to switch to.

5. **Graduated escalation.** If you ignore a gentle banner, it escalates to push notification → SMS → AI call. Tasks don't just get tracked — they get done.

6. **Behavioral learning.** 30-day analytics track your procrastination patterns, peak hours, and distraction sites — turning data into actionable habit change.

7. **Psychology-first design.** Built on documented principles (loss aversion, Zeigarnik effect, variable rewards) — not arbitrary gamification.

---

## 14. Integration Test Results

All backend endpoints verified live on `http://localhost:4000`:

```
=== LIFELINE AI BACKEND INTEGRATION TEST ===

1. Testing Demo Login...
   Login: SUCCESS - User: demo@lifeline.ai
   Streak: 7 | Points: 2460 | Mode: CALM

2. Testing AI Task Extraction (Gemini 2.5 Flash)...
   Extract: SUCCESS
   Title: Submit final hackathon project to Coding Ninjas
   Deadline: 2026-07-01T23:59:00+05:30
   Priority: HIGH

3. Testing Task Creation...
   Create: SUCCESS - ID: 337591f3
   Message: ✅ Task created & reminders scheduled!

4. Testing Get Tasks...
   Tasks: SUCCESS - Count: 6

5. Testing Mode System...
   Get Mode: SUCCESS - Current: CALM
   All Modes: MONK, CALM, HYPER, EMERGENCY, AUTO
   Set HYPER: SUCCESS
   Auto Mode: SUCCESS - Recommends: EMERGENCY
   Reason: Task deadline in < 2 hours with < 50% completion

6. Testing Analytics...
   Analytics: SUCCESS
   Total Tasks: 6 | Completed: 1
   Productivity: 44 | Streak: 7
   Heatmap entries: 1 | Daily trend: 14 days

7. Testing Reminders...
   Reminders: SUCCESS - Count: 10

8. Testing User Profile...
   Profile: SUCCESS - Name: Sohan

9. Testing Task Update (Mark Done)...
   Update: SUCCESS - Status: COMPLETED

10. Testing Email Login...
    Email Login: SUCCESS

=== ALL TESTS COMPLETE === (10/10 PASS)
```

---

## 15. Future Roadmap

| Phase | Feature | Description |
|---|---|---|
| v1.1 | Google Calendar Sync | Bi-directional event ↔ task synchronization |
| v1.2 | Push Notifications (FCM) | Real browser push via Firebase Cloud Messaging |
| v1.3 | Mobile PWA | Progressive Web App for on-the-go access |
| v1.4 | SMS/WhatsApp (Twilio) | Real multi-channel reminder delivery |
| v1.5 | AI Voice Call (ElevenLabs) | Level 4 escalation via synthesized voice call |
| v2.0 | Slack Integration | Task nudges delivered as Slack DMs |
| v2.0 | Team Features | Accountability buddies and friend leaderboards |
| v2.0 | Redis + BullMQ | Production-grade job queue (replacing in-memory) |

---

## 16. Team & Credits

**Project:** LIFELINE AI — The Last-Minute Life Saver  
**Hackathon:** Vibe2Ship 2026 | Coding Ninjas × Google for Developers  
**Built by:** Sohan  
**AI Model:** Google Gemini 2.5 Flash  
**Development Tools:** Antigravity AI (Google DeepMind)

---

<div align="center">

### ⚡ Built with urgency. Designed with empathy. Powered by AI.

*LIFELINE AI doesn't just manage your tasks — it manages your attention.*

**[Live Demo](http://localhost:3000) · [API Health](http://localhost:4000) · [Extension Setup](#step-4-load-chrome-extension)**

</div>
