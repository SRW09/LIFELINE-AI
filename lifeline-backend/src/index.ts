import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { prisma } from './lib/prisma';
import { initQueues } from './jobs/queue';
import tasksRouter from './routes/tasks';
import usersRouter from './routes/users';
import modeRouter from './routes/mode';
import analyticsRouter from './routes/analytics';
import authRouter from './routes/auth';
import remindersRouter from './routes/reminders';

dotenv.config();

const app = express();
const httpServer = createServer(app);

export const io = new Server(httpServer, {
  cors: {
    origin: [process.env.FRONTEND_URL || 'http://localhost:3000', /chrome-extension:\/\/.*/],
    credentials: true,
  },
});

app.use(cors({
  origin: [process.env.FRONTEND_URL || 'http://localhost:3000', /chrome-extension:\/.*/],
  credentials: true,
}));
app.use(express.json());

// Root status landing page
app.get('/', (_, res) => {
  res.send(`
    <html>
      <head>
        <title>LIFELINE AI Backend</title>
        <style>
          body { background: #0C0C14; color: #fff; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
          .card { background: #131320; padding: 40px; border-radius: 16px; border: 1px solid #7C3AED; text-align: center; box-shadow: 0 0 30px rgba(124,58,237,0.3); }
          h1 { color: #A78BFA; margin-bottom: 10px; }
          p { color: #9CA3AF; margin-bottom: 20px; }
          .badge { background: #10B981; color: #000; font-weight: bold; padding: 6px 14px; border-radius: 20px; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>⚡ LIFELINE AI Backend</h1>
          <p>API Server is online and ready.</p>
          <span class="badge">● ONLINE (Port 4000)</span>
          <div style="margin-top: 30px; font-size: 13px; color: #6B7280;">
            Web App running at <a href="http://localhost:3000" style="color: #A78BFA;">http://localhost:3000</a>
          </div>
        </div>
      </body>
    </html>
  `);
});

// Health check
app.get('/health', (_, res) => {
  res.json({ status: 'ok', service: 'LIFELINE AI Backend', version: '1.0.0' });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/users', usersRouter);
app.use('/api/mode', modeRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/reminders', remindersRouter);

// SSE endpoint for extension real-time updates
app.get('/api/stream', (req, res) => {
  const userId = (req.query.userId as string) || 'demo-user';
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent('connected', { userId, timestamp: new Date().toISOString() });

  const interval = setInterval(() => {
    sendEvent('heartbeat', { timestamp: new Date().toISOString() });
  }, 30000);

  // Subscribe to socket.io room for this user
  const onModeChange = (data: unknown) => sendEvent('mode_changed', data);
  const onTaskUpdate = (data: unknown) => sendEvent('task_updated', data);

  req.on('close', () => {
    clearInterval(interval);
  });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId as string;
  if (userId) {
    socket.join(`user:${userId}`);
    console.log(`[Socket] User ${userId} connected`);
  }

  socket.on('disconnect', () => {
    console.log(`[Socket] User ${userId} disconnected`);
  });
});

const PORT = process.env.PORT || 4000;

async function start() {
  await initQueues();
  httpServer.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════╗
║   ⚡ LIFELINE AI Backend Running     ║
║   http://localhost:${PORT}               ║
║   Powered by Gemini AI + BullMQ     ║
╚══════════════════════════════════════╝
    `);
  });
}

start().catch(console.error);
