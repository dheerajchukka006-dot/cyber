import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let cachedApp: App | null = null;
let cachedProjectId: string | null = null;
let serviceAccountActive = false;

function readAppletConfigProjectId(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '../../firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (typeof raw?.projectId === 'string' && raw.projectId && raw.projectId !== 'remixed-project-id') {
        return raw.projectId;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export function getFirebaseAdminApp(): App | null {
  if (cachedApp) return cachedApp;
  if (getApps().length > 0) {
    cachedApp = getApp();
    return cachedApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || readAppletConfigProjectId();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (!projectId) {
    return null;
  }

  cachedProjectId = projectId;

  if (clientEmail && privateKeyRaw) {
    const privateKey = privateKeyRaw.replace(/\\n/g, '\n');
    cachedApp = initializeApp({
      projectId,
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
    serviceAccountActive = true;
    return cachedApp;
  }

  // Zero-IAM mode: supports cryptographic verifyIdToken() on every Firebase project
  cachedApp = initializeApp({ projectId });
  serviceAccountActive = false;
  return cachedApp;
}

export function getAdminAuthInstance(): Auth | null {
  const app = getFirebaseAdminApp();
  return app ? getAuth(app) : null;
}

export function getAdminProjectId(): string | null {
  if (!cachedProjectId) {
    getFirebaseAdminApp();
  }
  return cachedProjectId;
}

export function hasServiceAccountCredentials(): boolean {
  if (!cachedApp) {
    getFirebaseAdminApp();
  }
  return serviceAccountActive;
}
