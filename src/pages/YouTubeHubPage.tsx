import { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, Clock, ExternalLink, Play, Search, ShieldCheck } from 'lucide-react';
import { COURSES } from '../../shared/curriculum.ts';
import {
  YOUTUBE_CATEGORIES,
  type Difficulty,
  type RouteKey,
  type YouTubeCategory,
  type YouTubeChannelRecord,
  type YouTubeVideoRecord,
  type YouTubeWatchHistoryRecord,
} from '../../shared/types.ts';
import type { BookmarkRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { ChannelLogo, YouTubePlayerModal } from '../components/YouTubeReferenceSection.tsx';

interface YouTubeHubPageProps {
  channels: YouTubeChannelRecord[];
  videos: YouTubeVideoRecord[];
  watchHistory: YouTubeWatchHistoryRecord[];
  sourceMode: 'firestore' | 'server_catalog';
  loading: boolean;
  syncing: boolean;
  bookmarks: BookmarkRecord[];
  onNavigate: (route: RouteKey, param?: string, secondary?: string) => void;
  onToggleBookmark: (itemType: BookmarkRecord['itemType'], itemId: string, title: string) => Promise<void>;
  onRecordWatched: (video: YouTubeVideoRecord) => Promise<void>;
  onSeedCatalog: () => Promise<{ channelsCount: number; videosCount: number }>;
}

const DIFFICULTY_FILTERS: { id: 'all' | Difficulty; label: string }[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'foundation', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
  { id: 'professional', label: 'Professional' },
];

export function YouTubeHubPage({
  channels,
  videos,
  watchHistory,
  sourceMode,
  loading,
  syncing,
  bookmarks,
  onNavigate,
  onToggleBookmark,
  onRecordWatched,
  onSeedCatalog,
}: YouTubeHubPageProps) {
  const { user, isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | YouTubeCategory>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | Difficulty>('all');
  const [viewMode, setViewMode] = useState<'all' | 'videos' | 'channels' | 'recommended'>('all');
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoRecord | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const normalizedQuery = search.trim().toLowerCase();

  const filteredChannels = useMemo(() => {
    return channels.filter((ch) => {
      if (selectedCategory !== 'all' && ch.category !== selectedCategory && !ch.categories.includes(selectedCategory)) {
        return false;
      }
      if (selectedDifficulty !== 'all' && ch.difficulty !== selectedDifficulty) {
        return false;
      }
      if (normalizedQuery) {
        const hay = `${ch.name} ${ch.handle} ${ch.description} ${ch.category} ${ch.categories.join(' ')}`.toLowerCase();
        return hay.includes(normalizedQuery);
      }
      return true;
    });
  }, [channels, selectedCategory, selectedDifficulty, normalizedQuery]);

  const filteredVideos = useMemo(() => {
    return videos.filter((vid) => {
      if (viewMode === 'recommended' && !vid.recommended) return false;
      if (selectedCategory !== 'all' && vid.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'all' && vid.difficulty !== selectedDifficulty) return false;
      if (normalizedQuery) {
        const hay = `${vid.title} ${vid.channelName} ${vid.topic} ${vid.whyUseful} ${vid.category} ${vid.description}`.toLowerCase();
        return hay.includes(normalizedQuery);
      }
      return true;
    });
  }, [videos, viewMode, selectedCategory, selectedDifficulty, normalizedQuery]);

  const handleOpenVideo = (video: YouTubeVideoRecord) => {
    setActiveVideo(video);
    void onRecordWatched(video);
  };

  const handleAdminSync = async () => {
    setSyncNotice(null);
    try {
      const res = await onSeedCatalog();
      setSyncNotice(`Synced ${res.channelsCount} verified channels and ${res.videosCount} verified videos to Firestore.`);
    } catch (err) {
      setSyncNotice(err instanceof Error ? err.message : 'Unable to sync catalog to Firestore.');
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD] min-h-screen">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        {/* Hero / Header */}
        <header className="pb-12 border-b border-[#F2EBDD]/10">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">
            External Reference Library
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <h1 className="font-display text-[clamp(2.6rem,5.2vw,4.5rem)] font-medium leading-[1.03] text-[#F2EBDD]">
                YouTube Learning Hub
              </h1>
              <p className="mt-5 text-[15px] leading-relaxed text-[#B8B0A3] max-w-2xl">
                A curated directory of official cybersecurity YouTube channels and live-verified reference videos mapped directly to OBSIDIAN tracks, courses, and lessons. Every video listed here is external third-party material distinct from original OBSIDIAN coursework.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col items-start lg:items-end gap-3 text-xs tabular-nums">
              <div className="flex items-center gap-6 text-[#B8B0A3]">
                <div>
                  <span className="block font-display text-3xl text-[#C7A875]">{channels.length}</span>
                  <span>Official Channels</span>
                </div>
                <div>
                  <span className="block font-display text-3xl text-[#F2EBDD]">{videos.length}</span>
                  <span>Verified Videos</span>
                </div>
              </div>
              <p className="inline-flex items-center gap-1.5 text-[11px] text-[#B8B0A3]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C7A875]" />
                {sourceMode === 'firestore'
                  ? 'Live directory synced from Firestore'
                  : 'Verified reference catalog ready for Firestore sync'}
              </p>
            </div>
          </div>

          {sourceMode === 'server_catalog' && isAdmin ? (
            <div className="mt-8 surface-panel p-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#B8B0A3] max-w-2xl">
                Administrator notice: Firestore collections <span className="font-mono text-[#F2EBDD]">youtubeChannels</span> and{' '}
                <span className="font-mono text-[#F2EBDD]">youtubeVideos</span> are currently empty. Persist the verified catalog once so you can manage channels, links, and course mappings directly from the Administration Centre.
              </p>
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleAdminSync()}
                className="btn-champagne px-5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {syncing ? 'Syncing to Firestore...' : 'Sync Verified Library to Firestore'}
              </button>
            </div>
          ) : null}

          {syncNotice ? <p className="mt-4 text-xs text-[#C7A875]">{syncNotice}</p> : null}
        </header>

        {/* Controls: Search, Category, Level, View */}
        <section className="py-8 border-b border-[#F2EBDD]/10 space-y-5" aria-label="Filter YouTube resources">
          <div className="flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
            <div className="relative flex-1 max-w-xl">
              <Search className="h-4 w-4 text-[#B8B0A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search channels, topics, video titles, or creators..."
                className="w-full bg-[#191817] border border-[#F2EBDD]/15 pl-10 pr-4 py-2.5 text-sm text-[#F2EBDD] placeholder:text-[#B8B0A3]/60 focus:border-[#C7A875] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              {(
                [
                  { id: 'all', label: 'All Resources' },
                  { id: 'recommended', label: 'Recommended' },
                  { id: 'videos', label: `Videos (${filteredVideos.length})` },
                  { id: 'channels', label: `Channels (${filteredChannels.length})` },
                ] as { id: typeof viewMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`pb-1 transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === tab.id
                      ? 'border-b border-[#C7A875] text-[#C7A875] font-semibold'
                      : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer whitespace-nowrap"
                >
                  Manage in Admin →
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`cursor-pointer transition-colors ${
                selectedCategory === 'all' ? 'text-[#C7A875] font-semibold' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
              }`}
            >
              All Topics
            </button>
            {YOUTUBE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer transition-colors ${
                  selectedCategory === cat ? 'text-[#C7A875] font-semibold' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs pt-2 border-t border-[#F2EBDD]/6">
            <span className="text-[#80664A]">Level:</span>
            {DIFFICULTY_FILTERS.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setSelectedDifficulty(lvl.id)}
                className={`cursor-pointer transition-colors ${
                  selectedDifficulty === lvl.id ? 'text-[#F2EBDD] font-semibold underline underline-offset-4 decoration-[#C7A875]' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </section>

        {/* Recently Watched (authenticated users with history) */}
        {user && watchHistory.length > 0 && viewMode !== 'channels' ? (
          <section className="py-10 border-b border-[#F2EBDD]/10">
            <div className="flex items-center gap-2 text-xs text-[#C7A875] mb-5">
              <Clock className="h-3.5 w-3.5" />
              <span className="font-semibold tracking-wider">Recently Watched</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {watchHistory.slice(0, 4).map((entry) => {
                const match = videos.find((v) => v.id === entry.videoId);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      if (match) handleOpenVideo(match);
                    }}
                    className="surface-panel text-left overflow-hidden group cursor-pointer"
                  >
                    <div className="aspect-video bg-[#101010] overflow-hidden">
                      <img
                        src={entry.thumbnailUrl}
                        alt={entry.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                      />
                    </div>
                    <div className="p-3.5">
                      <p className="text-[11px] text-[#C7A875] truncate">{entry.channelName}</p>
                      <p className="text-xs font-medium text-[#F2EBDD] line-clamp-2 mt-1">{entry.title}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {loading ? (
          <div className="py-20 text-center text-sm text-[#B8B0A3]">Loading verified YouTube reference directory...</div>
        ) : null}

        {/* Recommended / Filtered Videos */}
        {!loading && viewMode !== 'channels' ? (
          <section className="py-12 border-b border-[#F2EBDD]/10">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-3xl font-medium text-[#F2EBDD]">
                  {viewMode === 'recommended' ? 'Recommended Reference Videos' : 'Curated Video Library'}
                </h2>
                <p className="text-xs text-[#B8B0A3] mt-1">
                  Click any thumbnail to open the embedded privacy-enhanced player, or jump directly to the linked OBSIDIAN lesson.
                </p>
              </div>
              <span className="text-xs text-[#80664A] tabular-nums">{filteredVideos.length} shown</span>
            </div>

            {filteredVideos.length === 0 ? (
              <p className="text-sm text-[#B8B0A3] surface-panel p-8">
                No videos match the current filter combination. Clear a filter or search term to view all verified references.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVideos.map((video) => {
                  const saved = bookmarks.some((b) => b.itemType === 'youtube_video' && b.itemId === video.id);
                  const relatedCourse = COURSES.find((c) => c.id === video.courseId);
                  const relatedLesson = relatedCourse?.modules
                    .flatMap((m) => m.lessons)
                    .find((l) => l.id === video.lessonId);

                  return (
                    <article key={video.id} className="surface-panel flex flex-col overflow-hidden group">
                      <div className="relative aspect-video bg-[#101010] overflow-hidden border-b border-[#F2EBDD]/8">
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-[1.02] transition-all duration-300"
                        />
                        <button
                          type="button"
                          onClick={() => handleOpenVideo(video)}
                          aria-label={`Play ${video.title}`}
                          className="absolute inset-0 flex items-center justify-center bg-[#101010]/35 group-hover:bg-[#101010]/15 transition-colors cursor-pointer"
                        >
                          <span className="h-12 w-12 bg-[#101010]/85 border border-[#C7A875] flex items-center justify-center text-[#C7A875] group-hover:bg-[#C7A875] group-hover:text-[#101010] transition-colors">
                            <Play className="h-5 w-5 ml-0.5" fill="currentColor" />
                          </span>
                        </button>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ChannelLogo src={video.channelLogoUrl} name={video.channelName} className="h-7 w-7" />
                              <a
                                href={video.channelUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-medium text-[#C7A875] hover:text-[#F2EBDD] truncate"
                              >
                                {video.channelName}
                              </a>
                            </div>
                            {video.recommended ? (
                              <span className="text-[10px] uppercase tracking-[0.16em] text-[#C7A875] shrink-0">
                                Recommended
                              </span>
                            ) : null}
                          </div>

                          <h3 className="font-display text-xl font-medium text-[#F2EBDD] leading-snug">
                            {video.title}
                          </h3>
                          <p className="mt-1.5 text-[11px] text-[#B8B0A3] capitalize">
                            {video.difficulty} · {video.topic} · {video.language}
                          </p>
                          <p className="mt-2.5 text-xs leading-relaxed text-[#B8B0A3]">{video.whyUseful}</p>

                          {relatedCourse ? (
                            <button
                              type="button"
                              onClick={() =>
                                relatedLesson
                                  ? onNavigate('lesson', relatedCourse.id, relatedLesson.id)
                                  : onNavigate('course-detail', relatedCourse.id)
                              }
                              className="mt-3 text-[11px] text-[#F2EBDD]/85 hover:text-[#C7A875] text-left block cursor-pointer"
                            >
                              Related OBSIDIAN {relatedLesson ? 'Lesson' : 'Course'}:{' '}
                              <span className="underline underline-offset-2 decoration-[#C7A875]/60">
                                {relatedLesson ? relatedLesson.title : relatedCourse.title}
                              </span>
                            </button>
                          ) : null}
                        </div>

                        <div className="pt-3 border-t border-[#F2EBDD]/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-3.5">
                            <button
                              type="button"
                              onClick={() => handleOpenVideo(video)}
                              className="text-[#C7A875] hover:text-[#F2EBDD] font-medium cursor-pointer"
                            >
                              Watch
                            </button>
                            <a
                              href={video.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#B8B0A3] hover:text-[#F2EBDD]"
                            >
                              YouTube
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                          <div className="flex items-center gap-3">
                            {video.linkVerified ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#80664A]">
                                <CheckCircle2 className="h-3 w-3 text-[#C7A875]" />
                                Verified
                              </span>
                            ) : null}
                            {user ? (
                              <button
                                type="button"
                                onClick={() => void onToggleBookmark('youtube_video', video.id, video.title)}
                                className="inline-flex items-center gap-1 text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
                              >
                                <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}

        {/* Searchable Official Channel Directory */}
        {!loading && viewMode !== 'videos' && viewMode !== 'recommended' ? (
          <section className="pt-12">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-3xl font-medium text-[#F2EBDD]">
                  Official Channel Directory
                </h2>
                <p className="text-xs text-[#B8B0A3] mt-1">
                  All recommended creators and institutional cybersecurity channels organized by discipline.
                </p>
              </div>
              <span className="text-xs text-[#80664A] tabular-nums">{filteredChannels.length} channels</span>
            </div>

            {filteredChannels.length === 0 ? (
              <p className="text-sm text-[#B8B0A3] surface-panel p-8">
                No channels match the current filters.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredChannels.map((ch) => {
                  const saved = bookmarks.some((b) => b.itemType === 'youtube_channel' && b.itemId === ch.id);
                  const videoCount = videos.filter((v) => v.channelId === ch.id).length;
                  return (
                    <article key={ch.id} className="surface-panel p-6 flex flex-col justify-between gap-5">
                      <div>
                        <div className="flex items-start gap-4">
                          <ChannelLogo src={ch.logoUrl} name={ch.name} className="h-12 w-12" />
                          <div className="min-w-0 flex-1">
                            <h3 className="font-display text-xl font-medium text-[#F2EBDD] truncate">
                              {ch.name}
                            </h3>
                            <p className="text-xs text-[#C7A875] font-mono truncate">{ch.handle}</p>
                            <p className="text-[11px] text-[#B8B0A3] capitalize mt-1">
                              {ch.difficulty} · {ch.language}
                            </p>
                          </div>
                        </div>

                        <p className="mt-4 text-xs text-[#80664A]">{ch.categories.join(' · ')}</p>
                        <p className="mt-2 text-xs leading-relaxed text-[#B8B0A3]">{ch.description}</p>
                      </div>

                      <div className="pt-4 border-t border-[#F2EBDD]/8 flex items-center justify-between gap-3 text-xs">
                        <a
                          href={ch.channelUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#C7A875] hover:text-[#F2EBDD] font-medium"
                        >
                          Open Channel
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <div className="flex items-center gap-3 text-[#B8B0A3]">
                          <span className="tabular-nums text-[11px]">
                            {videoCount} {videoCount === 1 ? 'video' : 'videos'}
                          </span>
                          {user ? (
                            <button
                              type="button"
                              onClick={() => void onToggleBookmark('youtube_channel', ch.id, ch.name)}
                              className="inline-flex items-center gap-1 hover:text-[#C7A875] cursor-pointer"
                              aria-label={`Bookmark ${ch.name}`}
                            >
                              <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}
      </div>

      {activeVideo ? (
        <YouTubePlayerModal
          video={activeVideo}
          onClose={() => setActiveVideo(null)}
          onNavigate={onNavigate}
          isBookmarked={bookmarks.some(
            (b) => b.itemType === 'youtube_video' && b.itemId === activeVideo.id,
          )}
          onToggleBookmark={() =>
            void onToggleBookmark('youtube_video', activeVideo.id, activeVideo.title)
          }
        />
      ) : null}
    </div>
  );
}
