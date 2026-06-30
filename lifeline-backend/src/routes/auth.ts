import { Router } from 'express';
import { prisma } from '../lib/prisma';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'lifeline_secret';

// Demo login — creates user if not exists (no password for hackathon)
router.post('/login', async (req, res) => {
  try {
    const { email, name } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email required' });
    }

    let user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) {
      user = await prisma.user.create({
        data: {
          id: uuidv4(),
          email,
          name: name || email.split('@')[0],
          timezone: 'Asia/Kolkata',
        },
      });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    
    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        streak: user.streak,
        totalPoints: user.totalPoints,
        defaultMode: user.defaultMode,
      },
    });
  } catch (error) {
    console.error('[Auth] Login error:', error);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// Demo quick-login with pre-seeded user
router.post('/demo', async (req, res) => {
  try {
    let user = await prisma.user.findUnique({ where: { email: 'demo@lifeline.ai' } });
    
    if (!user) {
      user = await prisma.user.create({
        data: {
          id: uuidv4(),
          email: 'demo@lifeline.ai',
          name: 'Demo User',
          timezone: 'Asia/Kolkata',
          streak: 7,
          totalPoints: 2450,
          defaultMode: 'CALM',
          avgProcrastMins: 34,
          completionRate: 0.78,
          topDistraction: 'youtube.com',
        },
      });
      
      // Seed some demo tasks
      const tasks = [
        {
          id: uuidv4(),
          userId: user.id,
          title: 'Submit Hackathon Project',
          priority: 'CRITICAL',
          status: 'IN_PROGRESS',
          deadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
          completionPct: 65,
          reminderMode: 'HYPER',
          source: 'MANUAL',
          aiPriorityScore: 9.2,
        },
        {
          id: uuidv4(),
          userId: user.id,
          title: 'Review pitch deck slides',
          priority: 'HIGH',
          status: 'PENDING',
          deadline: new Date(Date.now() + 4 * 60 * 60 * 1000),
          completionPct: 0,
          reminderMode: 'HYPER',
          source: 'MANUAL',
          aiPriorityScore: 8.1,
        },
        {
          id: uuidv4(),
          userId: user.id,
          title: 'Write README documentation',
          priority: 'MEDIUM',
          status: 'PENDING',
          deadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
          completionPct: 30,
          reminderMode: 'CALM',
          source: 'EXTENSION',
          aiPriorityScore: 5.5,
        },
        {
          id: uuidv4(),
          userId: user.id,
          title: 'Team sync meeting preparation',
          priority: 'MEDIUM',
          status: 'COMPLETED',
          deadline: new Date(Date.now() - 3 * 60 * 60 * 1000),
          completionPct: 100,
          reminderMode: 'CALM',
          source: 'CALENDAR',
          aiPriorityScore: 6.0,
          completedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
        },
      ];
      
      for (const task of tasks) {
        await prisma.task.create({ data: task });
      }
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    
    return res.json({ token, user });
  } catch (error) {
    console.error('[Auth] Demo login error:', error);
    return res.status(500).json({ error: 'Demo login failed' });
  }
});

// Middleware: verify JWT
export function authenticate(req: any, res: any, next: any) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    const decoded = jwt.verify(auth.replace('Bearer ', ''), JWT_SECRET) as any;
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export default router;
