import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { CheckCircle2, ExternalLink, RefreshCw, Trash2 } from 'lucide-react';
import { COURSES } from '../../shared/curriculum.ts';
import {
  YOUTUBE_CATEGORIES,
  type Difficulty,
  type YouTubeCategory,
  type YouTubeChannelRecord,
  type YouTubeVideoRecord,
} from '../../shared/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OperationType, db, handleFirestoreError, makeSafeDocId } from '../lib/firebase.ts';
import { ChannelLogo } from './YouTubeReferenceSection.tsx';

interface AdminYouTubePanelProps {
  onSeedCatalog: () => Promise<{ channelsCount: number; videosCount: number }>;
  writeAudit: (action: string, target: string, details: string) => Promise<void>;
  setNotice: (msg: string | null) => void;
  onLibraryChanged: () => Promise<void>;
}

function extractVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v') || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function AdminYouTubePanel({
  onSeedCatalog,
  writeAudit,
  setNotice,
  onLibraryChanged,
}: AdminYouTubePanelProps) {
  const { user } = useAuth();
  const [channels, setChannels] = useState<YouTubeChannelRecord[]>([]);
  const [videos, setVideos] = useState<YouTubeVideoRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Channel form state
  const [chName, setChName] = useState('');
  const [chHandle, setChHandle] = useState('');
  const [chUrl, setChUrl] = useState('');
  const [chLogo, setChLogo] = useState('');
  const [chCategory, setChCategory] = useState<YouTubeCategory>('Cybersecurity Fundamentals & Networking');
  const [chDiff, setChDiff] = useState<Difficulty>('foundation');
  const [chDesc, setChDesc] = useState('');
  const [chLang, setChLang] = useState('English');

  // Video form state
  const [vUrl, setVUrl] = useState('');
  const [vTitle, setVTitle] = useState('');
  const [vChannelId, setVChannelId] = useState('');
  const [vThumb, setVThumb] = useState('');
  const [vDesc, setVDesc] = useState('');
  const [vWhy, setVWhy] = useState('');
  const [vCategory, setVCategory] = useState<YouTubeCategory>('Cybersecurity Fundamentals & Networking');
  const [vDiff, setVDiff] = useState<Difficulty>('foundation');
  const [vTopic, setVTopic] = useState('');
  const [vLang, setVLang] = useState('English');
  const [vCourseId, setVCourseId] = useState(COURSES[0]?.id || '');
  const [vLessonId, setVLessonId] = useState('');
  const [vRecommended, setVRecommended] = useState(true);
  const [vVerified, setVVerified] = useState(false);
  const [vVerifiedAt, setVVerifiedAt] = useState('');

  const selectedCourse = COURSES.find((c) => c.id === vCourseId);
  const availableLessons = selectedCourse ? selectedCourse.modules.flatMap((m) => m.lessons) : [];

  const loadFromFirestore = useCallback(async () => {
    setLoading(true);
    try {
      const [cSnap, vSnap] = await Promise.all([
        getDocs(query(collection(db, 'youtubeChannels'), limit(100))),
        getDocs(query(collection(db, 'youtubeVideos'), limit(200))),
      ]);
      const chRows = cSnap.docs
        .map((d) => ({ ...(d.data() as YouTubeChannelRecord), id: d.id }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setChannels(chRows);
      if (chRows.length > 0 && !vChannelId) {
        setVChannelId(chRows[0].id);
      }
      setVideos(
        vSnap.docs
          .map((d) => ({ ...(d.data() as YouTubeVideoRecord), id: d.id }))
          .sort((a, b) => Number(b.recommended) - Number(a.recommended) || a.title.localeCompare(b.title)),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'adminYouTube');
    } finally {
      setLoading(false);
    }
  }, [vChannelId]);

  useEffect(() => {
    void loadFromFirestore();
  }, [loadFromFirestore]);

  const handleSeed = async () => {
    setSeeding(true);
    setNotice(null);
    try {
      const res = await onSeedCatalog();
      await writeAudit(
        'youtube.catalog_seeded',
        'youtube',
        `Seeded ${res.channelsCount} verified channels and ${res.videosCount} verified videos.`,
      );
      setNotice(`Synced ${res.channelsCount} verified channels and ${res.videosCount} verified videos to Firestore.`);
      await loadFromFirestore();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Seed operation failed.');
    } finally {
      setSeeding(false);
    }
  };

  const verifyUrlOnServer = async (targetUrl: string) => {
    if (!user) return null;
    const token = await user.getIdToken();
    const res = await fetch('/api/youtube/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: targetUrl.trim() }),
    });
    return (await res.json()) as {
      available: boolean;
      kind?: 'video' | 'channel';
      youtubeVideoId?: string;
      videoUrl?: string;
      title?: string;
      authorName?: string;
      authorUrl?: string;
      thumbnailUrl?: string;
      verifiedAtIso?: string;
      error?: string;
    };
  };

  const handleVerifyDraftVideo = async () => {
    if (!vUrl.trim()) return;
    setVerifying(true);
    setNotice(null);
    try {
      const result = await verifyUrlOnServer(vUrl);
      if (!result || !result.available) {
        setVVerified(false);
        setNotice(result?.error || 'Could not verify this YouTube URL.');
        return;
      }
      if (result.title && !vTitle) setVTitle(result.title);
      if (result.thumbnailUrl) setVThumb(result.thumbnailUrl);
      if (result.videoUrl) setVUrl(result.videoUrl);
      setVVerified(true);
      setVVerifiedAt(result.verifiedAtIso || new Date().toISOString());
      setNotice(`Verified live via YouTube oEmbed: "${result.title || vTitle}"`);
    } catch {
      setNotice('Verification request failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !chName.trim() || !chHandle.trim() || !chUrl.trim()) return;
    const id = makeSafeDocId('ch', chName.toLowerCase().slice(0, 28), String(Date.now()).slice(-4));
    try {
      await setDoc(doc(db, 'youtubeChannels', id), {
        id,
        name: chName.trim().slice(0, 120),
        handle: chHandle.trim().startsWith('@') ? chHandle.trim().slice(0, 80) : `@${chHandle.trim()}`.slice(0, 80),
        channelUrl: chUrl.trim().slice(0, 300),
        logoUrl: chLogo.trim().slice(0, 512),
        category: chCategory,
        categories: [chCategory],
        difficulty: chDiff,
        description: chDesc.trim().slice(0, 600),
        language: chLang.trim().slice(0, 40) || 'English',
        verified: true,
        featured: false,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit('youtube.channel_added', id, `Added channel: ${chName.trim()}`);
      setChName('');
      setChHandle('');
      setChUrl('');
      setChLogo('');
      setChDesc('');
      setNotice('YouTube channel added to Firestore.');
      await loadFromFirestore();
      await onLibraryChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `youtubeChannels/${id}`);
    }
  };

  const handleDeleteChannel = async (ch: YouTubeChannelRecord) => {
    try {
      await deleteDoc(doc(db, 'youtubeChannels', ch.id));
      await writeAudit('youtube.channel_removed', ch.id, `Removed channel: ${ch.name}`);
      setNotice(`Removed channel "${ch.name}".`);
      await loadFromFirestore();
      await onLibraryChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `youtubeChannels/${ch.id}`);
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !vUrl.trim() || !vTitle.trim() || !vWhy.trim()) return;
    const ytId = extractVideoId(vUrl.trim());
    if (!ytId) {
      setNotice('Enter a valid YouTube watch or youtu.be video link.');
      return;
    }
    const ch = channels.find((c) => c.id === vChannelId);
    if (!ch) {
      setNotice('Please select or add a YouTube channel first.');
      return;
    }
    const docId = makeSafeDocId('yt', ytId, String(Date.now()).slice(-4));
    try {
      await setDoc(doc(db, 'youtubeVideos', docId), {
        id: docId,
        channelId: ch.id,
        channelName: ch.name.slice(0, 120),
        channelUrl: ch.channelUrl.slice(0, 300),
        channelLogoUrl: ch.logoUrl.slice(0, 512),
        youtubeVideoId: ytId,
        videoUrl: `https://www.youtube.com/watch?v=${ytId}`,
        thumbnailUrl: (vThumb.trim() || `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`).slice(0, 512),
        title: vTitle.trim().slice(0, 200),
        description: (vDesc.trim() || vWhy.trim()).slice(0, 600),
        whyUseful: vWhy.trim().slice(0, 400),
        category: vCategory,
        difficulty: vDiff,
        language: vLang.trim().slice(0, 40) || 'English',
        topic: (vTopic.trim() || vCategory).slice(0, 100),
        courseId: vCourseId,
        lessonId: vLessonId,
        linkVerified: vVerified,
        verifiedAtIso: vVerified ? vVerifiedAt || new Date().toISOString() : '',
        recommended: vRecommended,
        available: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit('youtube.video_added', docId, `Added video: ${vTitle.trim()}`);
      setVUrl('');
      setVTitle('');
      setVThumb('');
      setVDesc('');
      setVWhy('');
      setVTopic('');
      setVVerified(false);
      setVVerifiedAt('');
      setNotice('YouTube video reference saved to Firestore.');
      await loadFromFirestore();
      await onLibraryChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `youtubeVideos/${docId}`);
    }
  };

  const handleToggleVideoField = async (
    vid: YouTubeVideoRecord,
    field: 'recommended' | 'available',
  ) => {
    try {
      await updateDoc(doc(db, 'youtubeVideos', vid.id), {
        [field]: !vid[field],
        updatedAt: serverTimestamp(),
      });
      await writeAudit('youtube.video_updated', vid.id, `Set ${field}=${String(!vid[field])}`);
      await loadFromFirestore();
      await onLibraryChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `youtubeVideos/${vid.id}`);
    }
  };

  const handleReverifyVideo = async (vid: YouTubeVideoRecord) => {
    setNotice(`Checking live availability for "${vid.title}"...`);
    try {
      const res = await verifyUrlOnServer(vid.videoUrl);
      const isOk = Boolean(res?.available);
      await updateDoc(doc(db, 'youtubeVideos', vid.id), {
        linkVerified: isOk,
        available: isOk,
        verifiedAtIso: res?.verifiedAtIso || new Date().toISOString(),
        ...(isOk && res?.thumbnailUrl ? { thumbnailUrl: res.thumbnailUrl.slice(0, 512) } : {}),
        updatedAt: serverTimestamp(),
      });
      await writeAudit('youtube.video_verified', vid.id, `available=${String(isOk)}`);
      setNotice(
        isOk
          ? `Link verified live: "${vid.title}".`
          : `Marked unavailable: ${res?.error || 'YouTube link did not return 200.'}`,
      );
      await loadFromFirestore();
      await onLibraryChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `youtubeVideos/${vid.id}`);
    }
  };

  const handleDeleteVideo = async (vid: YouTubeVideoRecord) => {
    try {
      await deleteDoc(doc(db, 'youtubeVideos', vid.id));
      await writeAudit('youtube.video_removed', vid.id, `Removed video: ${vid.title}`);
      setNotice(`Removed video "${vid.title}".`);
      await loadFromFirestore();
      await onLibraryChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `youtubeVideos/${vid.id}`);
    }
  };

  return (
    <div className="space-y-10">
      {/* Sync Header */}
      <div className="surface-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-[#F2EBDD]">YouTube Reference Library (Firestore)</h2>
          <p className="text-xs text-[#B8B0A3] mt-1 tabular-nums">
            {channels.length} channels · {videos.length} video references stored in Firestore.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void loadFromFirestore()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs border border-[#F2EBDD]/20 hover:border-[#C7A875] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="btn-champagne px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'Syncing...' : 'Seed Verified Library (22 Channels / 27 Videos)'}
          </button>
        </div>
      </div>

      {/* Add Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <form onSubmit={(e) => void handleAddChannel(e)} className="surface-panel p-6 space-y-4">
          <h3 className="font-display text-2xl">Add Reference Channel</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Channel name"
              value={chName}
              onChange={(e) => setChName(e.target.value)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
            />
            <input
              required
              placeholder="@handle"
              value={chHandle}
              onChange={(e) => setChHandle(e.target.value)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
            />
          </div>
          <input
            required
            type="url"
            placeholder="https://www.youtube.com/@channel"
            value={chUrl}
            onChange={(e) => setChUrl(e.target.value)}
            className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
          />
          <input
            type="url"
            placeholder="Optional logo HTTPS URL"
            value={chLogo}
            onChange={(e) => setChLogo(e.target.value)}
            className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
          />
          <div className="grid grid-cols-3 gap-3">
            <select
              value={chCategory}
              onChange={(e) => setChCategory(e.target.value as YouTubeCategory)}
              className="col-span-2 bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2.5 text-xs focus:border-[#C7A875] focus:outline-none"
            >
              {YOUTUBE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={chDiff}
              onChange={(e) => setChDiff(e.target.value as Difficulty)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2.5 text-xs focus:border-[#C7A875] focus:outline-none"
            >
              <option value="foundation">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="professional">Professional</option>
            </select>
          </div>
          <input
            placeholder="Language (e.g. English)"
            value={chLang}
            onChange={(e) => setChLang(e.target.value)}
            className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
          />
          <textarea
            required
            rows={2}
            placeholder="Short channel description"
            value={chDesc}
            onChange={(e) => setChDesc(e.target.value)}
            className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
          />
          <button type="submit" className="btn-champagne w-full py-2.5 text-xs font-semibold cursor-pointer">
            Save Channel
          </button>
        </form>

        <form onSubmit={(e) => void handleAddVideo(e)} className="surface-panel p-6 space-y-4">
          <h3 className="font-display text-2xl">Add &amp; Verify Video Reference</h3>
          <div className="flex gap-2">
            <input
              required
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={vUrl}
              onChange={(e) => {
                setVUrl(e.target.value);
                setVVerified(false);
              }}
              className="flex-1 bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
            />
            <button
              type="button"
              disabled={verifying || !vUrl.trim()}
              onClick={() => void handleVerifyDraftVideo()}
              className="px-4 py-2.5 text-xs border border-[#C7A875]/50 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {verifying ? 'Checking...' : 'Verify Link'}
            </button>
          </div>
          {vVerified ? (
            <p className="text-[11px] text-[#C7A875] inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Live-verified via YouTube oEmbed
            </p>
          ) : null}
          <input
            required
            placeholder="Video title"
            value={vTitle}
            onChange={(e) => setVTitle(e.target.value)}
            className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={vChannelId}
              onChange={(e) => setVChannelId(e.target.value)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2.5 text-xs focus:border-[#C7A875] focus:outline-none"
            >
              <option value="">Select channel...</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Topic (e.g. DNS, SQLi)"
              value={vTopic}
              onChange={(e) => setVTopic(e.target.value)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={vCourseId}
              onChange={(e) => {
                setVCourseId(e.target.value);
                setVLessonId('');
              }}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2.5 text-xs focus:border-[#C7A875] focus:outline-none"
            >
              <option value="">No specific course</option>
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              value={vLessonId}
              onChange={(e) => setVLessonId(e.target.value)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2.5 text-xs focus:border-[#C7A875] focus:outline-none"
            >
              <option value="">All lessons in course</option>
              {availableLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select
              value={vCategory}
              onChange={(e) => setVCategory(e.target.value as YouTubeCategory)}
              className="col-span-2 bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2.5 text-xs focus:border-[#C7A875] focus:outline-none"
            >
              {YOUTUBE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={vDiff}
              onChange={(e) => setVDiff(e.target.value as Difficulty)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2.5 text-xs focus:border-[#C7A875] focus:outline-none"
            >
              <option value="foundation">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="professional">Professional</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="Language (verified)"
              value={vLang}
              onChange={(e) => setVLang(e.target.value)}
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
            />
            <label className="flex items-center gap-2 text-xs text-[#B8B0A3] cursor-pointer px-2">
              <input
                type="checkbox"
                checked={vRecommended}
                onChange={(e) => setVRecommended(e.target.checked)}
                className="accent-[#C7A875]"
              />
              Mark as recommended
            </label>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Why this video is useful for OBSIDIAN students"
            value={vWhy}
            onChange={(e) => setVWhy(e.target.value)}
            className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
          />
          <button type="submit" className="btn-champagne w-full py-2.5 text-xs font-semibold cursor-pointer">
            Save Video Reference
          </button>
        </form>
      </div>

      {/* Managed Videos Table */}
      <div className="surface-panel p-6 overflow-x-auto">
        <h3 className="font-display text-2xl mb-4">Managed Video References ({videos.length})</h3>
        {videos.length === 0 ? (
          <p className="text-sm text-[#B8B0A3]">
            No videos stored in Firestore yet. Click &ldquo;Seed Verified Library&rdquo; above to persist all 22 verified channels and 27 live-verified videos.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#F2EBDD]/10 text-[#B8B0A3]">
              <tr>
                <th className="py-3 pr-4">Video</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EBDD]/8">
              {videos.map((v) => {
                const cTitle = COURSES.find((c) => c.id === v.courseId)?.title || 'General';
                return (
                  <tr key={v.id}>
                    <td className="py-3 pr-4 max-w-xs">
                      <a
                        href={v.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#F2EBDD] hover:text-[#C7A875] font-medium inline-flex items-center gap-1"
                      >
                        <span className="truncate max-w-[240px]">{v.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                      <p className="text-[11px] text-[#80664A] mt-0.5 capitalize">
                        {v.difficulty} · {v.topic}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-[#B8B0A3] whitespace-nowrap">{v.channelName}</td>
                    <td className="py-3 px-4 text-[#B8B0A3] max-w-[160px] truncate">{cTitle}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#B8B0A3]">
                      {v.available ? (v.linkVerified ? 'Verified' : 'Active') : 'Unavailable'}
                      {v.recommended ? ' · Rec.' : ''}
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => void handleReverifyVideo(v)}
                        className="text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleVideoField(v, 'recommended')}
                        className="text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer"
                      >
                        {v.recommended ? 'Unfeature' : 'Recommend'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleVideoField(v, 'available')}
                        className="text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer"
                      >
                        {v.available ? 'Hide' : 'Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteVideo(v)}
                        aria-label={`Remove ${v.title}`}
                        className="text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer inline-flex align-middle"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Managed Channels List */}
      <div className="surface-panel p-6">
        <h3 className="font-display text-2xl mb-4">Managed Channels ({channels.length})</h3>
        {channels.length === 0 ? (
          <p className="text-sm text-[#B8B0A3]">No channels stored in Firestore yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {channels.map((ch) => (
              <div key={ch.id} className="border border-[#F2EBDD]/10 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ChannelLogo src={ch.logoUrl} name={ch.name} className="h-9 w-9" />
                  <div className="min-w-0">
                    <a
                      href={ch.channelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#F2EBDD] hover:text-[#C7A875] truncate block"
                    >
                      {ch.name}
                    </a>
                    <p className="text-[11px] text-[#B8B0A3] truncate">{ch.handle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteChannel(ch)}
                  aria-label={`Delete ${ch.name}`}
                  className="text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
