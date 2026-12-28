# OBSIDIAN — The Digital Intelligence Experience

A full-stack, Firebase-powered cybersecurity learning platform featuring cinematic architectural design, structured learning pathways, courses, lesson progress tracking, authorized practice labs, server-verified analytical challenges, timed examinations with server-side grading, verifiable certificates, student dashboards, and an RBAC-protected administration centre.

## Architecture (100% Firebase + Node.js)

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Three.js (ambient hero atmosphere), Lucide Icons.
- **Backend**: Node.js + Express (`server.ts`) with TypeScript, Zod request validation, iframe-safe security headers, origin-aware CORS, sliding-window rate limiting, structured logging, and Firebase Admin ID token verification.
- **Managed Firebase Services**:
  - **Firebase Authentication**: Google Sign-In (`signInWithPopup`) plus Email/Password registration, sign-in, verification, and password reset flows.
  - **Cloud Firestore**: Authoritative database with composite indexes (`firestore.indexes.json`) and hardened Eight Pillars security rules (`firestore.rules`).
  - **Firebase Storage**: Secured upload rules (`storage.rules`) for profile images, course thumbnails, PDFs, lesson attachments, and certificates.
  - **Firebase Cloud Messaging**: Browser notification permission flow and FCM token registration helper (requires `VITE_FIREBASE_VAPID_KEY` and service worker registration on deployed HTTPS origins).
  - **Firebase App Check**: Optional reCAPTCHA v3 initialization when `VITE_RECAPTCHA_SITE_KEY` is configured.
  - **Firebase Emulator Suite**: Local emulator configuration in `firebase.json`.

## Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start full-stack Express + Vite server on port 3000
npm run lint       # TypeScript type checking (tsc --noEmit)
npm run lint:rules # ESLint verification for firestore.rules
npm test           # Run automated unit tests for security, tokens, and RBAC
npm run build      # Build frontend bundle and dist/server.mjs for production
npm start          # Run production Node.js server
```

## API Endpoints

- `GET /api/health` — Readiness and uptime probe
- `GET /api/auth/me` — Verify Firebase ID token and return authenticated caller claims
- `GET /api/platform/summary` — Real curriculum catalog counts
- `GET /api/courses` — Paginated course catalog metadata
- `GET /api/exams` — Public examination metadata (no answer keys)
- `POST /api/exams/:examId/start` (`POST /api/exams/:examId/attempts`) — Issue signed timed exam session without answer keys
- `POST /api/exams/:examId/submit` — Authoritative server-side grading, anti-replay nonce check, topic breakdown, and signed certificate generation
- `POST /api/challenges/:challengeId/verify` — Server-side challenge solution verification
- `POST /api/certificates/verify` — Constant-time HMAC certificate verification
- `POST /api/contact` — Validated public contact inquiry endpoint

## Enabling Additional Firebase Console Features

1. **Email/Password Authentication**: In Firebase Console → Authentication → Sign-in method, enable **Email/Password**.
2. **Firebase Storage**: Ensure your Storage bucket is activated and deploy `storage.rules` (`firebase deploy --only storage`).
3. **Cloud Messaging (Push)**: Generate a Web Push certificate key pair in Firebase Console → Project Settings → Cloud Messaging and set `VITE_FIREBASE_VAPID_KEY`.
4. **App Check**: Register your domain with reCAPTCHA v3 in Firebase Console → App Check and set `VITE_RECAPTCHA_SITE_KEY`.
5. **Firebase Admin SDK on Render**: On Starter Tier projects without IAM, ID token verification (`verifyIdToken`) works with zero IAM. On upgraded projects or standalone Render deployments, set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (server-side only).

## Deployment (GitHub → Render Node.js Web Service)

- Repository: `https://github.com/dheeraj-12399/cyber.git`
- Runtime: Node.js 22
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variables: copy placeholders from `.env.example` (never commit `.env` or private keys).

## Rules Review Reminder

Before opening the application broadly, review and test `firestore.rules` and `storage.rules` with the Firebase Emulator Suite (`firebase emulators:start`).
