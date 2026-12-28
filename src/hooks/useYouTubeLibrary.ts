import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  YouTubeChannelRecord,
  YouTubeVideoRecord,
  YouTubeWatchHistoryRecord,
} from '../../shared/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OperationType, db, handleFirestoreError, makeSafeDocId } from '../lib/firebase.ts';

export type YouTubeSourceMode = 'firestore' | 'server_catalog';

export function useYouTubeLibrary() {
  const { user, authReady, isAdmin } = useAuth();
  const uid = user?.uid;

  const [channels, setChannels] = useState<YouTubeChannelRecord[]>([]);
  const [videos, setVideos] = useState<YouTubeVideoRecord[]>([]);
  const [watchHistory, setWatchHistory] = useState<YouTubeWatchHistoryRecord[]>([]);
  const [sourceMode, setSourceMode] = useState<YouTubeSourceMode>('firestore');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const [chSnap, vidSnap] = await Promise.all([
        getDocs(query(collection(db, 'youtubeChannels'), where('verified', '==', true), limit(100))),
        getDocs(query(collection(db, 'youtubeVideos'), where('available', '==', true), limit(200))),
      ]);

      if (!chSnap.empty || !vidSnap.empty) {
        const fsChannels = chSnap.docs
          .map((d) => ({ ...(d.data() as YouTubeChannelRecord), id: d.id }))
          .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
        const fsVideos = vidSnap.docs
          .map((d) => ({ ...(d.data() as YouTubeVideoRecord), id: d.id }))
          .sort((a, b) => Number(b.recommended) - Number(a.recommended) || a.title.localeCompare(b.title));
        setChannels(fsChannels);
        setVideos(fsVideos);
        setSourceMode('firestore');
        return;
      }

      // Firestore collections are not seeded yet — fetch verified reference catalog from server API (never hardcoded in frontend)
      const res = await fetch('/api/youtube/catalog');
      if (res.ok) {
        const payload = (await res.json()) as {
          channels: Omit<YouTubeChannelRecord, 'createdBy'>[];
          videos: Omit<YouTubeVideoRecord, 'createdBy'>[];
        };
        setChannels(
          payload.channels
            .map((c) => ({ ...c, createdBy: 'verified-seed' }))
            .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name)),
        );
        setVideos(
          payload.videos
            .map((v) => ({ ...v, createdBy: 'verified-seed' }))
            .sort((a, b) => Number(b.recommended) - Number(a.recommended) || a.title.localeCompare(b.title)),
        );
        setSourceMode('server_catalog');
      }
    } catch {
      // Fallback to verified server catalog if Firestore public read is temporarily unavailable
      try {
        const res = await fetch('/api/youtube/catalog');
        if (res.ok) {
          const payload = (await res.json()) as {
            channels: Omit<YouTubeChannelRecord, 'createdBy'>[];
            videos: Omit<YouTubeVideoRecord, 'createdBy'>[];
          };
          setChannels(payload.channels.map((c) => ({ ...c, createdBy: 'verified-seed' })));
          setVideos(payload.videos.map((v) => ({ ...v, createdBy: 'verified-seed' })));
          setSourceMode('server_catalog');
        }
      } catch {
        setChannels([]);
        setVideos([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    if (!uid) {
      setWatchHistory([]);
      return;
    }
    try {
      const snap = await getDocs(
        query(collection(db, 'youtubeWatchHistory'), where('userId', '==', uid), limit(25)),
      );
      const rows = snap.docs
        .map((d) => {
          const raw = d.data();
          const ts = raw.watchedAt?.toDate ? raw.watchedAt.toDate().toISOString() : undefined;
          return {
            id: d.id,
            userId: String(raw.userId || ''),
            videoId: String(raw.videoId || ''),
            youtubeVideoId: String(raw.youtubeVideoId || ''),
            title: String(raw.title || ''),
            channelName: String(raw.channelName || ''),
            thumbnailUrl: String(raw.thumbnailUrl || ''),
            watchedAtIso: ts,
          };
        })
        .sort((a, b) => (b.watchedAtIso || '').localeCompare(a.watchedAtIso || ''));
      setWatchHistory(rows);
    } catch {
      setWatchHistory([]);
    }
  }, [uid]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  useEffect(() => {
    if (!authReady) return;
    void loadHistory();
  }, [authReady, uid, loadHistory]);

  const recordVideoWatched = useCallback(
    async (video: YouTubeVideoRecord) => {
      if (!uid) return;
      const docId = makeSafeDocId(uid, video.id);
      try {
        await setDoc(doc(db, 'youtubeWatchHistory', docId), {
          userId: uid,
          videoId: video.id,
          youtubeVideoId: video.youtubeVideoId,
          title: video.title.slice(0, 200),
          channelName: video.channelName.slice(0, 120),
          thumbnailUrl: video.thumbnailUrl.slice(0, 512),
          watchedAt: serverTimestamp(),
        });
        await loadHistory();
      } catch (err) {
        // Non-blocking if email is unverified; surface detailed error for unexpected denials
        if (user?.emailVerified) {
          handleFirestoreError(err, OperationType.WRITE, `youtubeWatchHistory/${docId}`);
        }
      }
    },
    [uid, user?.emailVerified, loadHistory],
  );

  // Explicit admin action to persist the verified reference catalog into Firestore (never runs silently on mount)
  const seedVerifiedCatalogToFirestore = useCallback(async (): Promise<{ channelsCount: number; videosCount: number }> => {
    if (!uid || !isAdmin) throw new Error('Administrator access required.');
    setSyncing(true);
    try {
      const res = await fetch('/api/youtube/catalog');
      if (!res.ok) throw new Error('Could not load verified catalog from server.');
      const payload = (await res.json()) as {
        channels: Omit<YouTubeChannelRecord, 'createdBy'>[];
        videos: Omit<YouTubeVideoRecord, 'createdBy'>[];
      };

      const chBatch = writeBatch(db);
      for (const ch of payload.channels) {
        chBatch.set(doc(db, 'youtubeChannels', ch.id), {
          ...ch,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await chBatch.commit();

      const vidBatch = writeBatch(db);
      for (const v of payload.videos) {
        vidBatch.set(doc(db, 'youtubeVideos', v.id), {
          ...v,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await vidBatch.commit();

      await loadLibrary();
      return {
        channelsCount: payload.channels.length,
        videosCount: payload.videos.length,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'youtubeSeedCatalog');
    } finally {
      setSyncing(false);
    }
  }, [uid, isAdmin, loadLibrary]);

  return {
    channels,
    videos,
    watchHistory,
    sourceMode,
    loading,
    syncing,
    refresh: loadLibrary,
    recordVideoWatched,
    seedVerifiedCatalogToFirestore,
  };
}
