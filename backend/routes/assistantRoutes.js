/**
 * AI Assistant routes
 * POST /assistant/chat  — authenticated, rate-limited
 *
 * Priority:
 *   1. Groq (llama-3.3-70b-versatile) — if GROQ_API_KEY is set
 *   2. Google Gemini (gemini-1.5-flash) — if GEMINI_API_KEY is set
 *   3. Canned campus responses — final fallback
 *
 * The API key NEVER leaves the backend.
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import rateLimit from 'express-rate-limit';

const r = Router();

/* 30 requests per minute per user */
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (req) => `ai:${req.user?.sub ?? req.ip}`,
  handler: (_, res) => res.status(429).json({
    success: false,
    message: 'Too many requests. Please wait a moment before sending another message.',
    errors: [{ code: 'RATE_LIMIT' }],
  }),
  standardHeaders: true,
  legacyHeaders: false,
});

/* ── System prompt — answers everything, campus-aware ── */
const SYSTEM_PROMPT = `You are Nexus AI, the intelligent assistant for NexusOne — the campus management platform for Chitkara University, Punjab, India.

You can answer ANY question the user asks — whether it's about campus services, academics, general knowledge, coding, science, math, history, or anything else.

For campus-related questions, you have deep knowledge of:
- Room bookings (Room Booking page in sidebar)
- Timetables and attendance (My Classes page)
- Maintenance requests (Maintenance page)
- Campus events and announcements
- Lost and Found
- Profile and account settings
- Shuttle routes and campus map

For general questions, answer helpfully and accurately like a knowledgeable assistant.

Keep responses clear and concise. Use markdown formatting (bold, bullet points) where it improves readability. Be friendly and helpful at all times.`;

/* ── Groq call ── */
async function groqChat(message, history = []) {
  const Groq = (await import('groq-sdk')).default;
  const groq = new Groq({ apiKey: env.groqApiKey });

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    /* inject conversation history */
    ...history.map(h => ({
      role: h.from === 'user' ? 'user' : 'assistant',
      content: h.text,
    })),
    { role: 'user', content: message },
  ];

  const completion = await groq.chat.completions.create({
    model: 'openai/gpt-oss-120b',
    messages,
    temperature: 0.7,
    max_tokens: 1024,
  });

  return completion.choices[0]?.message?.content ?? "I couldn't generate a response. Please try again.";
}

/* ── Gemini fallback ── */
async function geminiChat(message, history = []) {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(env.geminiApiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const geminiHistory = history.map(h => ({
    role: h.from === 'user' ? 'user' : 'model',
    parts: [{ text: h.text }],
  }));

  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
      { role: 'model', parts: [{ text: "Understood! I'm Nexus AI, ready to help with any question." }] },
      ...geminiHistory,
    ],
  });

  const result = await chat.sendMessage(message);
  return result.response.text();
}

/* ── Canned fallback ── */
const CANNED = {
  'room':         'You can book a room from the **Room Booking** page in your sidebar. Filter by type, pick an available slot, and confirm.',
  'book':         'To book a room: go to Room Booking → choose a room → select date and time → confirm.',
  'library':      'The main library is open **8 AM – 10 PM** (until midnight during exam week).',
  'cs lab':       'The CS Lab (CS-204) is on the 2nd floor of CS Block, open Mon–Sat 8 AM – 8 PM.',
  'maintenance':  'Report issues via the **Maintenance** page. Enter location, description and priority to get a ticket number.',
  'event':        'Browse upcoming events on the **Campus Events** page. Click Register to RSVP.',
  'attendance':   'Your attendance summary is on **My Classes → Attendance**. You need ≥75% per subject.',
  'password':     'To change your password, go to **Profile → Security → Change Password**.',
  'lost':         'Report or browse lost & found items on the **Lost & Found** page.',
  'schedule':     'Your weekly timetable is on **My Classes → Timetable**.',
  'notification': 'Your notifications appear in the bell icon and on the **Notifications** page.',
};

function cannedResponse(msg) {
  const lower = msg.toLowerCase();
  for (const [key, val] of Object.entries(CANNED)) {
    if (lower.includes(key)) return val;
  }
  return "I'm Nexus AI, your campus assistant. I can help with room bookings, timetables, attendance, maintenance, events, lost & found, and much more. What would you like to know?";
}

/* ── Main route ── */
r.post('/chat', authenticate, chatLimiter, asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    throw new AppError(400, 'message is required', 'VALIDATION');
  }
  if (message.length > 1000) {
    throw new AppError(400, 'Message too long (max 1000 characters)', 'VALIDATION');
  }

  let reply;
  let powered = 'canned';

  /* 1 — Try Groq first */
  if (env.groqApiKey) {
    try {
      reply = await groqChat(message.trim(), history.slice(-10));
      powered = 'groq';
    } catch (err) {
      logger.warn({ err: err.message }, 'Groq API failed — trying Gemini');
    }
  }

  /* 2 — Try Gemini if Groq failed or not configured */
  if (!reply && env.geminiApiKey) {
    try {
      reply = await geminiChat(message.trim(), history.slice(-10));
      powered = 'gemini';
    } catch (err) {
      logger.warn({ err: err.message }, 'Gemini API failed — using canned response');
    }
  }

  /* 3 — Canned fallback */
  if (!reply) {
    reply = cannedResponse(message);
    powered = 'canned';
  }

  res.json({
    success: true,
    message: 'Response generated',
    data: { reply, powered },
  });
}));

export default r;
