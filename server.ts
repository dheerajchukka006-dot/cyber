import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  CHALLENGES,
  COURSES,
  EXAMS,
  LABS,
  LEARNING_PATHS,
  TOTAL_LESSON_COUNT,
} from './shared/curriculum.ts';
import type {
  ExamGradingResult,
  GradedQuestionBreakdown,
  PublicExamQuestion,
  TopicPerformance,
} from './shared/types.ts';
import { CHALLENGE_ANSWERS, SERVER_EXAM_BANK } from './server/data/answerKeys.ts';
import {
  VERIFIED_YOUTUBE_CHANNELS,
  VERIFIED_YOUTUBE_VIDEOS,
} from './server/data/verifiedYouTubeCatalog.ts';
import { getAdminProjectId, hasServiceAccountCredentials } from './server/config/firebaseAdmin.ts';
import {
  requireAdmin,
  verifyFirebaseToken,
  type AuthenticatedRequest,
} from './server/middleware/auth.ts';
import {
  buildCertificateVerificationHash,
  createExamSessionToken,
  createRateLimiter,
  generateCertificateCode,
  originAwareCors,
  parseExamSessionToken,
  securityHeaders,
} from './server/security.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction =
  process.env.NODE_ENV === 'production' || path.basename(__dirname) === 'dist';
const PORT = Number(process.env.PORT || 3000);

// Track consumed exam session nonces to prevent duplicate final submissions
const consumedNonces = new Set<string>();

function logEvent(level: 'info' | 'warn' | 'error', event: string, meta?: Record<string, unknown>): void {
  const entry = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...(meta || {}),
  });
  if (level === 'error') console.error(entry);
  else console.log(entry);
}

const StartExamSchema = z.object({
  examId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
});

const SubmitExamSchema = z.object({
  sessionToken: z.string().min(20).max(2048),
  answers: z.record(z.string().max(64), z.array(z.string().max(32)).max(10)),
});

const VerifyChallengeSchema = z.object({
  answer: z.string().min(1).max(160),
});

const ContactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(160),
  topic: z.enum(['admissions', 'curriculum', 'enterprise', 'certification', 'general']),
  message: z.string().min(10).max(1500),
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(securityHeaders);
app.use(originAwareCors);
app.use(express.json({ limit: '64kb' }));

const apiLimiter = createRateLimiter(60_000, 120);
const sensitiveLimiter = createRateLimiter(60_000, 20);
app.use('/api', apiLimiter);

// Health check for Render readiness probes
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'obsidian-firebase-platform',
    authConfigured: Boolean(getAdminProjectId()),
    adminMode: hasServiceAccountCredentials() ? 'service-account' : 'token-verify',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
});

// Verify caller's Firebase ID token and return authoritative role claims
app.get('/api/auth/me', verifyFirebaseToken, (req: AuthenticatedRequest, res) => {
  res.json({
    user: req.authUser,
  });
});

// Real curriculum summary counts
app.get('/api/platform/summary', (_req, res) => {
  res.json({
    learningPaths: LEARNING_PATHS.length,
    courses: COURSES.length,
    lessons: TOTAL_LESSON_COUNT,
    labs: LABS.length,
    challenges: CHALLENGES.length,
    exams: EXAMS.length,
  });
});

// Paginated public course metadata
app.get('/api/courses', (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(req.query.limit || 20) || 20));
  const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : 'all';
  const filtered =
    difficulty !== 'all' ? COURSES.filter((c) => c.difficulty === difficulty) : COURSES;
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);
  res.json({
    courses: items,
    total: filtered.length,
    page,
    pageSize,
  });
});

// Public examination catalog (strictly omits answer keys)
app.get('/api/exams', (_req, res) => {
  res.json({ exams: EXAMS });
});

function handleStartExam(req: AuthenticatedRequest, res: Response): void {
  const parsed = StartExamSchema.safeParse({ examId: req.params.examId });
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid examination identifier.' });
    return;
  }

  const exam = EXAMS.find((e) => e.id === parsed.data.examId);
  const bank = SERVER_EXAM_BANK[parsed.data.examId];
  if (!exam || !bank) {
    res.status(404).json({ error: 'Examination not found.' });
    return;
  }

  const startedAt = Date.now();
  const expiresAt = startedAt + exam.durationMinutes * 60_000;
  const nonce = crypto.randomBytes(16).toString('hex');
  const sessionToken = createExamSessionToken({
    examId: exam.id,
    userId: req.authUser!.uid,
    startedAt,
    expiresAt,
    nonce,
  });

  const shuffled: PublicExamQuestion[] = [...bank]
    .sort(() => Math.random() - 0.5)
    .map(({ id, topic, type, marks, prompt, options }) => ({
      id,
      topic,
      type,
      marks,
      prompt,
      options: type === 'boolean' ? options : [...options].sort(() => Math.random() - 0.5),
    }));

  logEvent('info', 'exam_started', { examId: exam.id, uid: req.authUser!.uid });
  res.json({
    exam,
    sessionToken,
    startedAt,
    expiresAt,
    questions: shuffled,
  });
}

// Start a timed examination session (supports both canonical and RESTful alias routes)
app.post('/api/exams/:examId/start', sensitiveLimiter, verifyFirebaseToken, handleStartExam);
app.post('/api/exams/:examId/attempts', sensitiveLimiter, verifyFirebaseToken, handleStartExam);

// Authoritative server-side grading & certificate signing
app.post('/api/exams/:examId/submit', sensitiveLimiter, verifyFirebaseToken, (req: AuthenticatedRequest, res) => {
  const examId = String(req.params.examId || '');
  const exam = EXAMS.find((e) => e.id === examId);
  const bank = SERVER_EXAM_BANK[examId];
  if (!exam || !bank) {
    res.status(404).json({ error: 'Examination not found.' });
    return;
  }

  const parsed = SubmitExamSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Malformed examination submission payload.' });
    return;
  }

  const session = parseExamSessionToken(parsed.data.sessionToken);
  if (!session || session.examId !== exam.id || session.userId !== req.authUser!.uid) {
    res.status(403).json({ error: 'Invalid examination session token.' });
    return;
  }

  if (consumedNonces.has(session.nonce)) {
    res.status(409).json({ error: 'This examination session has already been submitted.' });
    return;
  }

  const now = Date.now();
  if (now > session.expiresAt + 15_000) {
    res.status(400).json({ error: 'Examination time window has expired.' });
    return;
  }

  consumedNonces.add(session.nonce);

  const validQuestionIds = new Set(bank.map((q) => q.id));
  for (const submittedKey of Object.keys(parsed.data.answers)) {
    if (!validQuestionIds.has(submittedKey)) {
      res.status(400).json({ error: 'Submission contains unknown question identifiers.' });
      return;
    }
  }

  let rawScore = 0;
  const topicBuckets = new Map<string, { correct: number; total: number }>();

  const gradedQuestions: GradedQuestionBreakdown[] = bank.map((q) => {
    const selectedRaw = parsed.data.answers[q.id] || [];
    const validOptionIds = new Set(q.options.map((o) => o.id));
    const selected = Array.from(new Set(selectedRaw.filter((id) => validOptionIds.has(id)))).sort();
    const expected = [...q.correctOptionIds].sort();
    const isCorrect =
      selected.length === expected.length && selected.every((val, idx) => val === expected[idx]);

    let marksEarned = 0;
    if (isCorrect) marksEarned = q.marks;
    else if (selected.length > 0 && exam.negativeMarking > 0) marksEarned = -exam.negativeMarking;
    rawScore += marksEarned;

    const bucket = topicBuckets.get(q.topic) || { correct: 0, total: 0 };
    bucket.total += 1;
    if (isCorrect) bucket.correct += 1;
    topicBuckets.set(q.topic, bucket);

    return {
      questionId: q.id,
      topic: q.topic,
      prompt: q.prompt,
      selectedOptionIds: selected,
      correctOptionIds: expected,
      isCorrect,
      marksEarned,
      maxMarks: q.marks,
      explanation: q.explanation,
    };
  });

  const clampedScore = Math.max(0, Math.min(exam.totalMarks, rawScore));
  const percentage = Math.round((clampedScore / exam.totalMarks) * 100);
  const passed = percentage >= exam.passPercentage;
  const submittedAt = new Date(now).toISOString();
  const durationSeconds = Math.max(1, Math.min(exam.durationMinutes * 60, Math.round((now - session.startedAt) / 1000)));
  const attemptId = `att_${crypto.randomBytes(6).toString('hex')}`;
  const certificateCode = passed ? generateCertificateCode(exam.id) : undefined;
  const verificationHash = buildCertificateVerificationHash({
    certificateCode: certificateCode || attemptId,
    userId: req.authUser!.uid,
    examId: exam.id,
    percentage,
    submittedAt,
  });

  const topicBreakdown: TopicPerformance[] = Array.from(topicBuckets.entries()).map(([topic, stats]) => ({
    topic,
    correct: stats.correct,
    total: stats.total,
    percentage: Math.round((stats.correct / stats.total) * 100),
  }));

  const weakTopics = topicBreakdown.filter((t) => t.percentage < 70).map((t) => t.topic);
  const recommendations =
    weakTopics.length > 0
      ? weakTopics.map((topic) => `Revisit modules and authorized labs covering ${topic} before your next attempt.`)
      : ['Performance exceeds benchmark across all tested domains. Proceed to the next learning pathway tier.'];

  const result: ExamGradingResult = {
    attemptId,
    examId: exam.id,
    examTitle: exam.title,
    score: clampedScore,
    totalMarks: exam.totalMarks,
    percentage,
    passPercentage: exam.passPercentage,
    passed,
    durationSeconds,
    submittedAt,
    verificationHash,
    certificateCode,
    topicBreakdown,
    questions: gradedQuestions,
    recommendations,
  };

  logEvent('info', 'exam_submitted', { examId: exam.id, uid: req.authUser!.uid, percentage, passed });
  res.json(result);
});

// Server-side challenge answer verification
app.post('/api/challenges/:challengeId/verify', sensitiveLimiter, verifyFirebaseToken, (req: AuthenticatedRequest, res) => {
  const challengeId = String(req.params.challengeId || '');
  const solution = CHALLENGE_ANSWERS[challengeId];
  if (!solution) {
    res.status(404).json({ error: 'Challenge not found.' });
    return;
  }

  const parsed = VerifyChallengeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid answer.' });
    return;
  }

  const normalized = parsed.data.answer.trim().toLowerCase();
  const solved = solution.accepted.includes(normalized);
  logEvent('info', 'challenge_attempt', { challengeId, uid: req.authUser!.uid, solved });
  res.json({
    challengeId,
    solved,
    pointsAwarded: solved ? solution.points : 0,
    explanation: solved
      ? solution.explanation
      : 'That answer does not match the expected value. Review the artifact and hint carefully.',
  });
});

// Constant-time certificate verification
app.post('/api/certificates/verify', sensitiveLimiter, (req, res) => {
  const schema = z.object({
    certificateCode: z.string().min(4).max(64),
    userId: z.string().min(1).max(128),
    examId: z.string().min(1).max(128),
    percentage: z.number().min(0).max(100),
    submittedAt: z.string().min(10).max(64),
    verificationHash: z.string().min(16).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ valid: false, error: 'Invalid verification fields.' });
    return;
  }
  const expected = buildCertificateVerificationHash({
    certificateCode: parsed.data.certificateCode,
    userId: parsed.data.userId,
    examId: parsed.data.examId,
    percentage: parsed.data.percentage,
    submittedAt: parsed.data.submittedAt,
  });
  const bufA = Buffer.from(expected, 'utf8');
  const bufB = Buffer.from(parsed.data.verificationHash, 'utf8');
  const valid = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  res.json({ valid });
});

// Validate public contact submissions
app.post('/api/contact', sensitiveLimiter, (req, res) => {
  const parsed = ContactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all contact fields accurately.' });
    return;
  }
  logEvent('info', 'contact_received', { topic: parsed.data.topic });
  res.status(201).json({
    received: true,
    referenceId: `INQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
  });
});

// Verified external YouTube reference catalog (used for initial Firestore seeding and transparent fallback before sync)
app.get('/api/youtube/catalog', (_req, res) => {
  res.json({
    channels: VERIFIED_YOUTUBE_CHANNELS,
    videos: VERIFIED_YOUTUBE_VIDEOS,
    verifiedAt: '2026-12-28T03:47:00.000Z',
  });
});

const VerifyYouTubeUrlSchema = z.object({
  url: z.string().url().max(300),
});

function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v') || '';
        return /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null;
      }
      const embedMatch = parsed.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) return embedMatch[1];
    }
    return null;
  } catch {
    return null;
  }
}

// Strict SSRF-guarded YouTube oEmbed link verifier (admin-only)
app.post('/api/youtube/verify', sensitiveLimiter, verifyFirebaseToken, requireAdmin, async (req: AuthenticatedRequest, res) => {
  const parsed = VerifyYouTubeUrlSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ available: false, error: 'Please provide a valid HTTPS YouTube URL.' });
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(parsed.data.url);
  } catch {
    res.status(400).json({ available: false, error: 'Invalid URL syntax.' });
    return;
  }

  const allowedHosts = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be']);
  if (parsedUrl.protocol !== 'https:' || !allowedHosts.has(parsedUrl.hostname.toLowerCase())) {
    res.status(400).json({ available: false, error: 'Only official https://www.youtube.com or https://youtu.be URLs are permitted.' });
    return;
  }

  const videoId = extractYouTubeVideoId(parsedUrl.toString());
  try {
    if (videoId) {
      const oembedTarget = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
      const upstream = await fetch(oembedTarget, { signal: AbortSignal.timeout(6000) });
      if (!upstream.ok) {
        res.json({
          available: false,
          kind: 'video',
          youtubeVideoId: videoId,
          verifiedAtIso: new Date().toISOString(),
          error: `YouTube oEmbed returned HTTP ${upstream.status}. Video may be private, removed, or embedding disabled.`,
        });
        return;
      }
      const data = (await upstream.json()) as {
        title?: string;
        author_name?: string;
        author_url?: string;
        thumbnail_url?: string;
      };
      res.json({
        available: true,
        kind: 'video',
        youtubeVideoId: videoId,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        title: String(data.title || '').slice(0, 200),
        authorName: String(data.author_name || '').slice(0, 120),
        authorUrl: String(data.author_url || '').slice(0, 300),
        thumbnailUrl: String(data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`).slice(0, 512),
        verifiedAtIso: new Date().toISOString(),
      });
      return;
    }

    // Channel handle URL verification
    if (!/^\/@[a-zA-Z0-9._-]+(\/.*)?$/.test(parsedUrl.pathname)) {
      res.status(400).json({ available: false, error: 'Provide a YouTube watch/youtu.be link or an official @handle channel URL.' });
      return;
    }
    const cleanChannelUrl = `https://www.youtube.com${parsedUrl.pathname.replace(/\/+$/, '')}`;
    const chRes = await fetch(cleanChannelUrl, {
      method: 'HEAD',
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    res.json({
      available: chRes.ok,
      kind: 'channel',
      channelUrl: cleanChannelUrl,
      status: chRes.status,
      verifiedAtIso: new Date().toISOString(),
    });
  } catch {
    res.json({
      available: false,
      verifiedAtIso: new Date().toISOString(),
      error: 'Unable to reach YouTube verification endpoint right now.',
    });
  }
});

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logEvent('error', 'unhandled_server_error', { message: err.message });
  res.status(500).json({ error: 'An internal server error occurred.' });
});

async function start(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const resolvedDist = fs.existsSync(distDir) ? distDir : __dirname;
    app.use((req, res, next) => {
      let normalized: string;
      try {
        normalized = path.posix.normalize(decodeURIComponent(req.path)).toLowerCase();
      } catch {
        res.status(400).end();
        return;
      }
      if (normalized === '/server.mjs' || normalized === '/server.mjs.map') {
        res.status(404).end();
        return;
      }
      next();
    });
    app.use(express.static(resolvedDist, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    logEvent('info', 'server_started', { port: PORT, env: isProduction ? 'production' : 'development' });
  });

  const shutdown = () => {
    logEvent('info', 'server_shutdown_initiated');
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  logEvent('error', 'server_boot_failed', { message: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
