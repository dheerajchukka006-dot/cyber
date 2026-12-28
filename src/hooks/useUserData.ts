import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OperationType, db, handleFirestoreError, makeSafeDocId } from '../lib/firebase.ts';
import type { AnnouncementRecord, CustomCourseRecord, ExamGradingResult } from '../../shared/types.ts';

export interface EnrollmentRecord {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  status: 'active' | 'completed';
  lastLessonId?: string;
}

export interface LessonProgressRecord {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
}

export interface BookmarkRecord {
  id: string;
  userId: string;
  itemType: 'course' | 'lesson' | 'lab' | 'path' | 'challenge' | 'youtube_video' | 'youtube_channel';
  itemId: string;
  title: string;
}

export interface LabProgressRecord {
  id: string;
  userId: string;
  labId: string;
  status: 'in_progress' | 'completed';
  completedSteps: string[];
}

export interface ChallengeSubmissionRecord {
  id: string;
  userId: string;
  challengeId: string;
  solved: boolean;
  pointsAwarded: number;
}

export interface ExamAttemptRecord {
  id: string;
  userId: string;
  examId: string;
  examTitle: string;
  status: 'in_progress' | 'submitted';
  score: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  verificationHash: string;
  durationSeconds: number;
  submittedAtIso?: string;
}

export interface CertificateRecord {
  id: string;
  certificateCode: string;
  userId: string;
  recipientName: string;
  examId: string;
  examTitle: string;
  percentage: number;
  verificationHash: string;
  issuedAtIso?: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  kind: 'milestone' | 'exam' | 'course' | 'system';
  read: boolean;
}

export function useUserData() {
  const { user, profile, authReady } = useAuth();
  const uid = user?.uid;

  const [loading, setLoading] = useState(false);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgressRecord[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [labProgress, setLabProgress] = useState<LabProgressRecord[]>([]);
  const [challengeSubmissions, setChallengeSubmissions] = useState<ChallengeSubmissionRecord[]>([]);
  const [examAttempts, setExamAttempts] = useState<ExamAttemptRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [customCourses, setCustomCourses] = useState<CustomCourseRecord[]>([]);

  const loadPublicData = useCallback(async () => {
    try {
      const courseSnap = await getDocs(
        query(collection(db, 'courses'), where('published', '==', true), limit(25)),
      );
      setCustomCourses(
        courseSnap.docs.map((d) => ({ ...(d.data() as CustomCourseRecord), id: d.id })),
      );
    } catch {
      // Public collections may be empty on initial boot; fail silently without crashing
    }
  }, []);

  const refresh = useCallback(async () => {
    await loadPublicData();
    if (!uid) {
      setEnrollments([]);
      setLessonProgress([]);
      setBookmarks([]);
      setLabProgress([]);
      setChallengeSubmissions([]);
      setExamAttempts([]);
      setCertificates([]);
      setNotifications([]);
      return;
    }

    setLoading(true);
    try {
      const [enr, lp, bm, labp, cs, ea, cert] = await Promise.all([
        getDocs(query(collection(db, 'enrollments'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'lessonProgress'), where('userId', '==', uid), limit(200))),
        getDocs(query(collection(db, 'bookmarks'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'labProgress'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'challengeSubmissions'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'examAttempts'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'certificates'), where('userId', '==', uid), limit(50))),
      ]);

      setEnrollments(enr.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EnrollmentRecord, 'id'>) })));
      setLessonProgress(lp.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonProgressRecord, 'id'>) })));
      setBookmarks(bm.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookmarkRecord, 'id'>) })));
      setLabProgress(labp.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LabProgressRecord, 'id'>) })));
      setChallengeSubmissions(
        cs.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChallengeSubmissionRecord, 'id'>) })),
      );
      setExamAttempts(
        ea.docs.map((d) => {
          const raw = d.data();
          const ts = raw.submittedAt?.toDate ? raw.submittedAt.toDate().toISOString() : undefined;
          return { id: d.id, ...(raw as Omit<ExamAttemptRecord, 'id'>), submittedAtIso: ts };
        }),
      );
      setCertificates(
        cert.docs.map((d) => {
          const raw = d.data();
          const ts = raw.issuedAt?.toDate ? raw.issuedAt.toDate().toISOString() : undefined;
          return { id: d.id, ...(raw as Omit<CertificateRecord, 'id'>), issuedAtIso: ts };
        }),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `userData:${uid}`);
    } finally {
      setLoading(false);
    }
  }, [uid, loadPublicData]);

  useEffect(() => {
    if (!authReady) return;
    void refresh();
  }, [authReady, uid, refresh]);

  // Real-time public announcements (bounded to 10 published docs)
  useEffect(() => {
    if (!authReady) return;
    const annQuery = query(
      collection(db, 'announcements'),
      where('published', '==', true),
      limit(10),
    );
    const unsubscribe = onSnapshot(
      annQuery,
      (snap) => {
        setAnnouncements(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) })),
        );
      },
      () => {
        // Public announcements collection may be empty or uninitialized on first boot
      },
    );
    return () => {
      unsubscribe();
    };
  }, [authReady]);

  // Real-time user-scoped notifications (bounded to 40 docs)
  useEffect(() => {
    if (!authReady || !uid) {
      setNotifications([]);
      return;
    }
    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(40),
    );
    const unsubscribe = onSnapshot(
      notifQuery,
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      },
    );
    return () => {
      unsubscribe();
    };
  }, [authReady, uid]);

  const enrollInCourse = useCallback(
    async (courseId: string, courseTitle: string, firstLessonId?: string) => {
      if (!uid) throw new Error('Sign in required.');
      const docId = makeSafeDocId(uid, courseId);
      const ref = doc(db, 'enrollments', docId);
      try {
        await setDoc(ref, {
          userId: uid,
          courseId,
          courseTitle: courseTitle.slice(0, 140),
          status: 'active',
          ...(firstLessonId ? { lastLessonId: firstLessonId } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await addDoc(collection(db, 'notifications'), {
          userId: uid,
          title: 'Enrolled in course',
          message: `You are now enrolled in ${courseTitle.slice(0, 120)}.`,
          kind: 'course',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refresh();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `enrollments/${docId}`);
      }
    },
    [uid, refresh],
  );

  const toggleLessonComplete = useCallback(
    async (courseId: string, lessonId: string, completed: boolean) => {
      if (!uid) throw new Error('Sign in required.');
      const docId = makeSafeDocId(uid, courseId, lessonId);
      const ref = doc(db, 'lessonProgress', docId);
      const existing = lessonProgress.find((p) => p.id === docId);
      try {
        if (existing) {
          await updateDoc(ref, {
            completed,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            userId: uid,
            courseId,
            lessonId,
            completed,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        const enrollId = makeSafeDocId(uid, courseId);
        if (enrollments.some((e) => e.id === enrollId)) {
          await updateDoc(doc(db, 'enrollments', enrollId), {
            lastLessonId: lessonId,
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
        await refresh();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `lessonProgress/${docId}`);
      }
    },
    [uid, lessonProgress, enrollments, refresh],
  );

  const toggleBookmark = useCallback(
    async (itemType: BookmarkRecord['itemType'], itemId: string, title: string) => {
      if (!uid) throw new Error('Sign in required.');
      const docId = makeSafeDocId(uid, itemType, itemId);
      const existing = bookmarks.find((b) => b.id === docId);
      try {
        if (existing) {
          await deleteDoc(doc(db, 'bookmarks', docId));
        } else {
          await setDoc(doc(db, 'bookmarks', docId), {
            userId: uid,
            itemType,
            itemId,
            title: title.slice(0, 140),
            createdAt: serverTimestamp(),
          });
        }
        await refresh();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `bookmarks/${docId}`);
      }
    },
    [uid, bookmarks, refresh],
  );

  const updateLabSteps = useCallback(
    async (labId: string, completedSteps: string[], totalSteps: number) => {
      if (!uid) throw new Error('Sign in required.');
      const safeSteps = completedSteps.slice(0, 30);
      const docId = makeSafeDocId(uid, labId);
      const ref = doc(db, 'labProgress', docId);
      const status = safeSteps.length >= totalSteps && totalSteps > 0 ? 'completed' : 'in_progress';
      const existing = labProgress.find((p) => p.id === docId);
      try {
        if (existing) {
          await updateDoc(ref, {
            status,
            completedSteps: safeSteps,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            userId: uid,
            labId,
            status,
            completedSteps: safeSteps,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refresh();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `labProgress/${docId}`);
      }
    },
    [uid, labProgress, refresh],
  );

  const recordChallengeSolved = useCallback(
    async (challengeId: string, pointsAwarded: number) => {
      if (!uid) throw new Error('Sign in required.');
      const docId = makeSafeDocId(uid, challengeId);
      const alreadySolved = challengeSubmissions.some((s) => s.id === docId && s.solved);
      if (alreadySolved) return;
      try {
        await setDoc(doc(db, 'challengeSubmissions', docId), {
          userId: uid,
          challengeId,
          solved: true,
          pointsAwarded,
          createdAt: serverTimestamp(),
        });
        await addDoc(collection(db, 'notifications'), {
          userId: uid,
          title: 'Challenge verified',
          message: `Solution verified for +${pointsAwarded} analytical points.`,
          kind: 'milestone',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refresh();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `challengeSubmissions/${docId}`);
      }
    },
    [uid, challengeSubmissions, refresh],
  );

  const recordExamResult = useCallback(
    async (result: ExamGradingResult) => {
      if (!uid) throw new Error('Sign in required.');
      const attemptId = makeSafeDocId(result.attemptId);
      try {
        await setDoc(doc(db, 'examAttempts', attemptId), {
          userId: uid,
          examId: result.examId,
          examTitle: result.examTitle.slice(0, 140),
          status: 'submitted',
          score: result.score,
          totalMarks: result.totalMarks,
          percentage: result.percentage,
          passed: result.passed,
          verificationHash: result.verificationHash,
          durationSeconds: result.durationSeconds,
          createdAt: serverTimestamp(),
          submittedAt: serverTimestamp(),
        });

        if (result.passed && result.certificateCode) {
          const certId = makeSafeDocId(result.certificateCode);
          await setDoc(doc(db, 'certificates', certId), {
            certificateCode: result.certificateCode,
            userId: uid,
            recipientName: (profile?.displayName || user?.displayName || 'Student').slice(0, 120),
            examId: result.examId,
            examTitle: result.examTitle.slice(0, 140),
            percentage: result.percentage,
            verificationHash: result.verificationHash,
            issuedAt: serverTimestamp(),
          });
          await addDoc(collection(db, 'notifications'), {
            userId: uid,
            title: 'Certificate issued',
            message: `Earned ${result.certificateCode} for passing ${result.examTitle}.`,
            kind: 'exam',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refresh();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `examAttempts/${attemptId}`);
      }
    },
    [uid, profile, user, refresh],
  );

  const markNotificationRead = useCallback(
    async (notificationId: string, read: boolean) => {
      if (!uid) return;
      try {
        await updateDoc(doc(db, 'notifications', notificationId), {
          read,
          updatedAt: serverTimestamp(),
        });
        setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, read } : n)));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
      }
    },
    [uid],
  );

  const dismissNotification = useCallback(
    async (notificationId: string) => {
      if (!uid) return;
      try {
        await deleteDoc(doc(db, 'notifications', notificationId));
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `notifications/${notificationId}`);
      }
    },
    [uid],
  );

  return {
    loading,
    enrollments,
    lessonProgress,
    bookmarks,
    labProgress,
    challengeSubmissions,
    examAttempts,
    certificates,
    notifications,
    announcements,
    customCourses,
    refresh,
    enrollInCourse,
    toggleLessonComplete,
    toggleBookmark,
    updateLabSteps,
    recordChallengeSolved,
    recordExamResult,
    markNotificationRead,
    dismissNotification,
  };
}
