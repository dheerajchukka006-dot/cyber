import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCertificateVerificationHash,
  createExamSessionToken,
  generateCertificateCode,
  parseExamSessionToken,
  signPayload,
  verifySignature,
} from '../server/security.ts';
import { CHALLENGE_ANSWERS, SERVER_EXAM_BANK } from '../server/data/answerKeys.ts';
import { CHALLENGES, COURSES, EXAMS, LABS } from '../shared/curriculum.ts';
import { BLUEPRINT_LIMITS } from '../shared/types.ts';

test('HMAC signature verification accepts intact payload and rejects tampering', () => {
  const payload = 'exam-foundation-readiness|user-123|70';
  const sig = signPayload(payload);
  assert.equal(verifySignature(payload, sig), true);
  assert.equal(verifySignature(`${payload}!`, sig), false);
  assert.equal(verifySignature(payload, '00'.repeat(32)), false);
});

test('Exam session tokens encode/verify integrity and reject modified expiration', () => {
  const now = Date.now();
  const token = createExamSessionToken({
    examId: 'exam-foundation-readiness',
    userId: 'uid_alpha',
    startedAt: now,
    expiresAt: now + 60_000,
    nonce: 'abc123def456',
  });

  const parsed = parseExamSessionToken(token);
  assert.ok(parsed);
  assert.equal(parsed.examId, 'exam-foundation-readiness');
  assert.equal(parsed.userId, 'uid_alpha');

  const [, sig] = token.split('.');
  const forgedPayload = Buffer.from(
    JSON.stringify({ examId: 'exam-foundation-readiness', userId: 'uid_alpha', startedAt: now, expiresAt: now + 999_999_999, nonce: 'abc123def456' }),
  ).toString('base64url');
  assert.equal(parseExamSessionToken(`${forgedPayload}.${sig}`), null);
});

test('Certificate codes and verification hashes are deterministic and bounded', () => {
  const code = generateCertificateCode('exam-foundation-readiness');
  assert.match(code, /^OBS-[A-Z0-9]{1,4}-[A-F0-9]{8}$/);

  const hashA = buildCertificateVerificationHash({
    certificateCode: code,
    userId: 'u1',
    examId: 'exam-foundation-readiness',
    percentage: 85,
    submittedAt: '2026-12-28T00:00:00.000Z',
  });
  const hashB = buildCertificateVerificationHash({
    certificateCode: code,
    userId: 'u1',
    examId: 'exam-foundation-readiness',
    percentage: 95,
    submittedAt: '2026-12-28T00:00:00.000Z',
  });
  assert.notEqual(hashA, hashB);
});

test('Every public exam and challenge has matching server-only answer records', () => {
  for (const exam of EXAMS) {
    const bank = SERVER_EXAM_BANK[exam.id];
    assert.ok(bank && bank.length === exam.questionCount, `Missing question bank for ${exam.id}`);
    const total = bank.reduce((sum, q) => sum + q.marks, 0);
    assert.equal(total, exam.totalMarks, `Marks mismatch for ${exam.id}`);
  }

  for (const challenge of CHALLENGES) {
    assert.ok(CHALLENGE_ANSWERS[challenge.id], `Missing answer key for ${challenge.id}`);
    assert.equal(Object.prototype.hasOwnProperty.call(challenge, 'accepted'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(challenge, 'answer'), false);
  }
});

test('Curriculum IDs adhere strictly to Firestore blueprint ID regex', () => {
  for (const c of COURSES) assert.match(c.id, BLUEPRINT_LIMITS.idPattern);
  for (const l of LABS) assert.match(l.id, BLUEPRINT_LIMITS.idPattern);
  for (const ch of CHALLENGES) assert.match(ch.id, BLUEPRINT_LIMITS.idPattern);
  for (const e of EXAMS) assert.match(e.id, BLUEPRINT_LIMITS.idPattern);
});

test('Project uses Firebase configuration exclusively with zero Supabase directory remnants', async () => {
  const fs = await import('node:fs');
  assert.equal(fs.existsSync('supabase'), false);
  assert.equal(fs.existsSync('firebase.json'), true);
  assert.equal(fs.existsSync('firestore.rules'), true);
  assert.equal(fs.existsSync('firestore.indexes.json'), true);
  assert.equal(fs.existsSync('storage.rules'), true);
});

test('Verified YouTube reference catalog satisfies Firestore blueprint and course mapping invariants', async () => {
  const { VERIFIED_YOUTUBE_CHANNELS, VERIFIED_YOUTUBE_VIDEOS } = await import(
    '../server/data/verifiedYouTubeCatalog.ts'
  );
  assert.equal(VERIFIED_YOUTUBE_CHANNELS.length, 22);
  assert.ok(VERIFIED_YOUTUBE_VIDEOS.length >= 20);

  const channelIds = new Set(VERIFIED_YOUTUBE_CHANNELS.map((c) => c.id));
  const courseIds = new Set(COURSES.map((c) => c.id));
  const lessonIds = new Set(COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => l.id))));

  for (const ch of VERIFIED_YOUTUBE_CHANNELS) {
    assert.match(ch.id, BLUEPRINT_LIMITS.idPattern);
    assert.match(ch.channelUrl, /^https:\/\/www\.youtube\.com\/@[a-zA-Z0-9._-]+$/);
    assert.equal(ch.verified, true);
  }

  for (const v of VERIFIED_YOUTUBE_VIDEOS) {
    assert.match(v.id, BLUEPRINT_LIMITS.idPattern);
    assert.ok(channelIds.has(v.channelId), `Unknown channelId ${v.channelId}`);
    assert.match(v.youtubeVideoId, /^[a-zA-Z0-9_-]{11}$/);
    assert.equal(v.videoUrl, `https://www.youtube.com/watch?v=${v.youtubeVideoId}`);
    assert.ok(courseIds.has(v.courseId), `Unknown courseId ${v.courseId}`);
    if (v.lessonId) {
      assert.ok(lessonIds.has(v.lessonId), `Unknown lessonId ${v.lessonId}`);
    }
    assert.equal(v.linkVerified, true);
  }
});


