import { useState } from 'react';
import { Bookmark, CheckCircle2, ExternalLink, Play, X } from 'lucide-react';
import { COURSES } from '../../shared/curriculum.ts';
import type { RouteKey, YouTubeVideoRecord } from '../../shared/types.ts';
import type { BookmarkRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

export function ChannelLogo({
  src,
  name,
  className = 'h-10 w-10',
}: {
  src?: string;
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (!src || failed) {
    return (
      <div
        className={`${className} shrink-0 bg-[#292725] border border-[#C7A875]/30 flex items-center justify-center font-display text-sm font-medium text-[#C7A875]`}
        aria-hidden="true"
      >
        {initials || 'YT'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} channel logo`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} shrink-0 object-cover border border-[#F2EBDD]/15 bg-[#191817]`}
    />
  );
}

export function YouTubePlayerModal({
  video,
  onClose,
  onNavigate,
  isBookmarked,
  onToggleBookmark,
}: {
  video: YouTubeVideoRecord;
  onClose: () => void;
  onNavigate: (route: RouteKey, param?: string, secondary?: string) => void;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
}) {
  const { user } = useAuth();
  const relatedCourse = COURSES.find((c) => c.id === video.courseId);
  const relatedLesson = relatedCourse?.modules
    .flatMap((m) => m.lessons)
    .find((l) => l.id === video.lessonId);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101010]/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#191817] border border-[#F2EBDD]/15 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#F2EBDD]/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ChannelLogo src={video.channelLogoUrl} name={video.channelName} className="h-8 w-8" />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C7A875]">
                External YouTube Reference
              </p>
              <p className="text-xs text-[#B8B0A3] truncate">{video.channelName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer"
            aria-label="Close video player"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="aspect-video w-full bg-[#101010]">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeVideoId}?rel=0&modestbranding=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EBDD] leading-snug">
                {video.title}
              </h2>
              <p className="mt-2 text-xs text-[#B8B0A3] flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="capitalize text-[#C7A875]">{video.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span>{video.topic}</span>
                <span aria-hidden="true">·</span>
                <span>{video.language}</span>
                {video.linkVerified ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#C7A875]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified via YouTube oEmbed
                    </span>
                  </>
                ) : null}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {user ? (
                <button
                  type="button"
                  onClick={onToggleBookmark}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
                  {isBookmarked ? 'Saved' : 'Bookmark'}
                </button>
              ) : null}
              <a
                href={video.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-champagne inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                Watch on YouTube
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#F2EBDD]/10 text-sm">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-1.5">
                Why This Video Helps
              </p>
              <p className="text-[#B8B0A3] leading-relaxed">{video.whyUseful}</p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-1.5">
                External Attribution &amp; Playback
              </p>
              <p className="text-[#B8B0A3] leading-relaxed text-xs">
                Hosted externally on{' '}
                <a
                  href={video.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C7A875] hover:underline"
                >
                  {video.channelName}
                </a>
                . This reference complements original OBSIDIAN lessons. If embedded playback is restricted in your network, use the direct YouTube link above.
              </p>
              {relatedCourse ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (relatedLesson) {
                      onNavigate('lesson', relatedCourse.id, relatedLesson.id);
                    } else {
                      onNavigate('course-detail', relatedCourse.id);
                    }
                  }}
                  className="mt-3 text-xs text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer text-left"
                >
                  Open Related OBSIDIAN Lesson: {relatedLesson ? relatedLesson.title : relatedCourse.title} →
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface YouTubeReferenceSectionProps {
  heading?: string;
  subheading?: string;
  videos: YouTubeVideoRecord[];
  bookmarks: BookmarkRecord[];
  onNavigate: (route: RouteKey, param?: string, secondary?: string) => void;
  onToggleBookmark: (itemType: BookmarkRecord['itemType'], itemId: string, title: string) => Promise<void>;
  onRecordWatched: (video: YouTubeVideoRecord) => Promise<void>;
}

export function YouTubeReferenceSection({
  heading = 'External YouTube Video References',
  subheading = 'Verified third-party educational videos curated to reinforce this OBSIDIAN curriculum. Clearly distinct from original OBSIDIAN lessons.',
  videos,
  bookmarks,
  onNavigate,
  onToggleBookmark,
  onRecordWatched,
}: YouTubeReferenceSectionProps) {
  const { user } = useAuth();
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoRecord | null>(null);

  if (videos.length === 0) return null;

  const openVideo = (video: YouTubeVideoRecord) => {
    setActiveVideo(video);
    void onRecordWatched(video);
  };

  return (
    <section className="mt-12 pt-10 border-t border-[#F2EBDD]/10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#C7A875] mb-1.5">
            External Reference Material · YouTube
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EBDD]">{heading}</h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#B8B0A3]">{subheading}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('youtube')}
          className="text-xs font-semibold text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer whitespace-nowrap"
        >
          Browse YouTube Learning Hub →
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {videos.map((video) => {
          const saved = bookmarks.some((b) => b.itemType === 'youtube_video' && b.itemId === video.id);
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
                  onClick={() => openVideo(video)}
                  aria-label={`Play ${video.title}`}
                  className="absolute inset-0 flex items-center justify-center bg-[#101010]/35 group-hover:bg-[#101010]/20 transition-colors cursor-pointer"
                >
                  <span className="h-12 w-12 bg-[#101010]/85 border border-[#C7A875] flex items-center justify-center text-[#C7A875] group-hover:bg-[#C7A875] group-hover:text-[#101010] transition-colors">
                    <Play className="h-5 w-5 ml-0.5" fill="currentColor" />
                  </span>
                </button>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <ChannelLogo src={video.channelLogoUrl} name={video.channelName} className="h-7 w-7" />
                    <div className="min-w-0">
                      <a
                        href={video.channelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#C7A875] hover:text-[#F2EBDD] truncate block"
                      >
                        {video.channelName}
                      </a>
                      <p className="text-[11px] text-[#B8B0A3] capitalize">
                        {video.difficulty} · {video.topic} · {video.language}
                      </p>
                    </div>
                  </div>

                  <h3 className="font-display text-xl font-medium text-[#F2EBDD] leading-snug">
                    {video.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#B8B0A3]">{video.whyUseful}</p>
                </div>

                <div className="pt-3 border-t border-[#F2EBDD]/8 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openVideo(video)}
                      className="text-[#C7A875] hover:text-[#F2EBDD] font-medium cursor-pointer"
                    >
                      Play Embedded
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
                  {user ? (
                    <button
                      type="button"
                      onClick={() => void onToggleBookmark('youtube_video', video.id, video.title)}
                      className="inline-flex items-center gap-1 text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
                    >
                      <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
                      {saved ? 'Saved' : 'Save'}
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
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
    </section>
  );
}
