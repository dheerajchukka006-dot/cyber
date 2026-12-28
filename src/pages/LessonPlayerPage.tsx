import { useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check } from 'lucide-react';
import { COURSES } from '../../shared/curriculum.ts';
import type { RouteKey, YouTubeVideoRecord } from '../../shared/types.ts';
import type { BookmarkRecord, LessonProgressRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { YouTubeReferenceSection } from '../components/YouTubeReferenceSection.tsx';

interface LessonPlayerPageProps {
  courseId: string;
  lessonId: string;
  onNavigate: (route: RouteKey, param?: string, secondary?: string) => void;
  lessonProgress: LessonProgressRecord[];
  bookmarks: BookmarkRecord[];
  youtubeVideos: YouTubeVideoRecord[];
  onToggleComplete: (courseId: string, lessonId: string, completed: boolean) => Promise<void>;
  onToggleBookmark: (itemType: BookmarkRecord['itemType'], itemId: string, title: string) => Promise<void>;
  onRecordWatched: (video: YouTubeVideoRecord) => Promise<void>;
}

export function LessonPlayerPage({
  courseId,
  lessonId,
  onNavigate,
  lessonProgress,
  bookmarks,
  youtubeVideos,
  onToggleComplete,
  onToggleBookmark,
  onRecordWatched,
}: LessonPlayerPageProps) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  const course = COURSES.find((c) => c.id === courseId);
  if (!course) {
    return (
      <div className="pt-32 pb-24 text-center px-6">
        <p className="font-display text-2xl">Lesson unavailable</p>
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="mt-4 btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer"
        >
          Back to Courses
        </button>
      </div>
    );
  }

  const orderedLessons = course.modules.flatMap((m) =>
    m.lessons.map((l) => ({ ...l, moduleTitle: m.title })),
  );
  const currentIdx = Math.max(0, orderedLessons.findIndex((l) => l.id === lessonId));
  const current = orderedLessons[currentIdx];
  const prev = currentIdx > 0 ? orderedLessons[currentIdx - 1] : null;
  const next = currentIdx < orderedLessons.length - 1 ? orderedLessons[currentIdx + 1] : null;

  const isCompleted = lessonProgress.some((p) => p.lessonId === current.id && p.completed);
  const isSaved = bookmarks.some((b) => b.itemType === 'lesson' && b.itemId === current.id);
  const completedCount = orderedLessons.filter((l) =>
    lessonProgress.some((p) => p.lessonId === l.id && p.completed),
  ).length;

  const handleToggle = async () => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    setSaving(true);
    try {
      await onToggleComplete(course.id, current.id, !isCompleted);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-24 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#F2EBDD]/10 mb-10">
          <button
            type="button"
            onClick={() => onNavigate('course-detail', course.id)}
            className="inline-flex items-center gap-2 text-xs text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {course.title}
          </button>
          <span className="text-xs text-[#B8B0A3] tabular-nums">
            Lesson {currentIdx + 1} of {orderedLessons.length} · {completedCount} completed
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <aside className="lg:col-span-4 order-2 lg:order-1">
            <div className="surface-panel p-5">
              <p className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Course Outline</p>
              <div className="space-y-1">
                {orderedLessons.map((lesson, idx) => {
                  const active = lesson.id === current.id;
                  const done = lessonProgress.some((p) => p.lessonId === lesson.id && p.completed);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => onNavigate('lesson', course.id, lesson.id)}
                      className={`w-full text-left px-3 py-2.5 text-xs flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#292725] text-[#C7A875]'
                          : 'text-[#B8B0A3] hover:bg-[#191817] hover:text-[#F2EBDD]'
                      }`}
                    >
                      <span className="truncate">
                        {idx + 1}. {lesson.title}
                      </span>
                      {done ? <Check className="h-3.5 w-3.5 shrink-0 text-[#C7A875]" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          <article className="lg:col-span-8 order-1 lg:order-2">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <p className="text-xs text-[#C7A875] tabular-nums">
                {current.moduleTitle} · {current.durationMinutes} min read
              </p>
              {user ? (
                <button
                  type="button"
                  onClick={() => void onToggleBookmark('lesson', current.id, current.title)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved' : 'Bookmark'}
                </button>
              ) : null}
            </div>

            <h1 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.1] text-[#F2EBDD] mb-6">
              {current.title}
            </h1>

            <div className="space-y-5 text-[15px] leading-[1.8] text-[#F2EBDD]/85 max-w-prose">
              {current.content.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>

            {current.codeExample ? (
              <div className="mt-10 surface-panel overflow-hidden">
                <div className="px-5 py-3 border-b border-[#F2EBDD]/10 text-xs text-[#B8B0A3]">
                  {current.codeExample.label}
                </div>
                <pre className="p-5 overflow-x-auto text-[13px] leading-relaxed font-mono text-[#F2EBDD]/90 bg-[#101010]">
                  <code>{current.codeExample.code}</code>
                </pre>
              </div>
            ) : null}

            <div className="mt-10 surface-panel p-6">
              <h2 className="text-xs font-semibold tracking-wider text-[#C7A875] mb-4">Key Takeaways</h2>
              <ul className="space-y-2.5 text-sm text-[#B8B0A3]">
                {current.keyTakeaways.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="mt-10 pt-8 border-t border-[#F2EBDD]/10 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleToggle()}
                className={`px-6 py-3 text-xs font-semibold tracking-wider transition-colors inline-flex items-center gap-2 cursor-pointer ${
                  isCompleted
                    ? 'border border-[#C7A875] text-[#C7A875] bg-[#191817]'
                    : 'btn-champagne'
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : null}
                {saving
                  ? 'Saving...'
                  : isCompleted
                    ? 'Completed — Mark Incomplete'
                    : user
                      ? 'Mark Lesson Complete'
                      : 'Sign In to Save Progress'}
              </button>

              <div className="flex items-center gap-3">
                {prev ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('lesson', course.id, prev.id)}
                    className="px-4 py-2.5 text-xs border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
                  >
                    Previous
                  </button>
                ) : null}
                {next ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('lesson', course.id, next.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
                  >
                    Next Lesson
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            {(() => {
              const exact = youtubeVideos.filter((v) => v.lessonId === current.id);
              const matched = exact.length > 0 ? exact : youtubeVideos.filter((v) => v.courseId === course.id);
              return (
                <YouTubeReferenceSection
                  heading="Companion External Video References"
                  subheading="Third-party YouTube explanations verified and mapped to this lesson. Original OBSIDIAN lesson content remains above."
                  videos={matched.slice(0, 4)}
                  bookmarks={bookmarks}
                  onNavigate={onNavigate}
                  onToggleBookmark={onToggleBookmark}
                  onRecordWatched={onRecordWatched}
                />
              );
            })()}
          </article>
        </div>
      </div>
    </div>
  );
}
