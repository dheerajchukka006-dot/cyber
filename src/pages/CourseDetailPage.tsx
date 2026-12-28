import { useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check } from 'lucide-react';
import { COURSES } from '../../shared/curriculum.ts';
import type { CustomCourseRecord, RouteKey, YouTubeVideoRecord } from '../../shared/types.ts';
import type { BookmarkRecord, EnrollmentRecord, LessonProgressRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { ArchitecturalImage } from '../components/ArchitecturalImage.tsx';
import { YouTubeReferenceSection } from '../components/YouTubeReferenceSection.tsx';

interface CourseDetailPageProps {
  courseId: string;
  onNavigate: (route: RouteKey, param?: string, secondary?: string) => void;
  enrollments: EnrollmentRecord[];
  lessonProgress: LessonProgressRecord[];
  bookmarks: BookmarkRecord[];
  customCourses: CustomCourseRecord[];
  youtubeVideos: YouTubeVideoRecord[];
  onEnroll: (courseId: string, courseTitle: string, firstLessonId?: string) => Promise<void>;
  onToggleBookmark: (itemType: BookmarkRecord['itemType'], itemId: string, title: string) => Promise<void>;
  onRecordWatched: (video: YouTubeVideoRecord) => Promise<void>;
}

export function CourseDetailPage({
  courseId,
  onNavigate,
  enrollments,
  lessonProgress,
  bookmarks,
  customCourses,
  youtubeVideos,
  onEnroll,
  onToggleBookmark,
  onRecordWatched,
}: CourseDetailPageProps) {
  const { user } = useAuth();
  const [enrolling, setEnrolling] = useState(false);

  const course = COURSES.find((c) => c.id === courseId);
  const custom = !course ? customCourses.find((c) => c.id === courseId) : undefined;

  if (!course && !custom) {
    return (
      <div className="pt-32 pb-24 text-center px-6">
        <h1 className="font-display text-3xl text-[#F2EBDD]">Course not found</h1>
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="mt-6 btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer"
        >
          Back to Courses
        </button>
      </div>
    );
  }

  const title = course ? course.title : custom!.title;
  const description = course ? course.description : custom!.description;
  const difficulty = course ? course.difficulty : custom!.difficulty;
  const category = course ? course.category : custom!.category;
  const durationHours = course ? course.durationHours : custom!.durationHours;
  const instructor = course ? course.instructor : custom!.instructor;

  const isEnrolled = enrollments.some((e) => e.courseId === courseId);
  const isSaved = bookmarks.some((b) => b.itemType === 'course' && b.itemId === courseId);
  const completedSet = new Set(lessonProgress.filter((p) => p.completed && p.courseId === courseId).map((p) => p.lessonId));

  const firstLesson = course?.modules[0]?.lessons[0];
  const allLessons = course ? course.modules.flatMap((m) => m.lessons) : [];
  const completedCount = allLessons.filter((l) => completedSet.has(l.id)).length;
  const pct = allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

  const handleEnroll = async () => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    setEnrolling(true);
    try {
      await onEnroll(courseId, title, firstLesson?.id);
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="inline-flex items-center gap-2 text-xs text-[#B8B0A3] hover:text-[#C7A875] mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Course Library
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 border-b border-[#F2EBDD]/10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#B8B0A3] mb-4 tabular-nums">
                <span className="capitalize text-[#C7A875]">{difficulty}</span>
                <span aria-hidden="true">·</span>
                <span>{category}</span>
                <span aria-hidden="true">·</span>
                <span>{durationHours} Hours</span>
              </div>
              <h1 className="font-display text-[clamp(2.2rem,4.5vw,3.8rem)] font-medium leading-[1.06] text-[#F2EBDD]">
                {title}
              </h1>
              <p className="mt-5 text-[15px] leading-[1.75] text-[#B8B0A3] max-w-2xl">{description}</p>
              <p className="mt-6 text-xs text-[#B8B0A3]">
                Lead Instructor: <span className="text-[#F2EBDD]">{instructor}</span>
                {course ? ` · ${course.instructorRole}` : ''}
              </p>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              {isEnrolled && firstLesson ? (
                <button
                  type="button"
                  onClick={() => onNavigate('lesson', courseId, firstLesson.id)}
                  className="btn-champagne inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold tracking-wider cursor-pointer"
                >
                  {completedCount > 0 ? 'Continue Learning' : 'Start First Lesson'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={() => void handleEnroll()}
                  className="btn-champagne px-7 py-3 text-xs font-semibold tracking-wider disabled:opacity-60 cursor-pointer"
                >
                  {enrolling ? 'Enrolling...' : user ? 'Enroll in Course' : 'Sign In to Enroll'}
                </button>
              )}

              {user ? (
                <button
                  type="button"
                  onClick={() => void onToggleBookmark('course', courseId, title)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved' : 'Save Course'}
                </button>
              ) : null}
            </div>
          </div>

          <div className="lg:col-span-5">
            <ArchitecturalImage
              slot={course?.visualSlot || 'architecture'}
              alt={title}
              className="w-full h-[300px] lg:h-full min-h-[320px] border border-[#F2EBDD]/10"
            />
          </div>
        </div>

        {course ? (
          <div className="pt-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-3xl font-medium">Syllabus</h2>
                {allLessons.length > 0 ? (
                  <span className="text-xs text-[#C7A875] tabular-nums">
                    {completedCount} of {allLessons.length} complete ({pct}%)
                  </span>
                ) : null}
              </div>

              <div className="space-y-6">
                {course.modules.map((mod, mIdx) => (
                  <div key={mod.id} className="surface-panel p-6">
                    <h3 className="text-xs font-semibold tracking-wider text-[#C7A875] mb-4">
                      0{mIdx + 1}. {mod.title}
                    </h3>
                    <div className="divide-y divide-[#F2EBDD]/8">
                      {mod.lessons.map((lesson) => {
                        const done = completedSet.has(lesson.id);
                        return (
                          <div
                            key={lesson.id}
                            className="py-4 flex items-center justify-between gap-4"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#F2EBDD] flex items-center gap-2">
                                {done ? <Check className="h-3.5 w-3.5 text-[#C7A875]" /> : null}
                                {lesson.title}
                              </p>
                              <p className="text-xs text-[#B8B0A3] mt-0.5 tabular-nums">
                                {lesson.durationMinutes} min · {lesson.summary}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onNavigate('lesson', courseId, lesson.id)}
                              className="text-xs text-[#C7A875] hover:text-[#F2EBDD] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {done ? 'Review' : 'Open'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-8">
              <div className="surface-panel p-6">
                <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Learning Objectives</h3>
                <ul className="space-y-3 text-sm text-[#B8B0A3]">
                  {course.objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
              <div className="surface-panel p-6">
                <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-3">Prerequisites</h3>
                <ul className="space-y-2 text-sm text-[#B8B0A3]">
                  {course.prerequisites.map((pre) => (
                    <li key={pre}>{pre}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="pt-14 surface-panel p-8 max-w-2xl">
            <h2 className="font-display text-2xl font-medium mb-3">Course Overview</h2>
            <p className="text-sm leading-relaxed text-[#B8B0A3]">
              This course was published via the OBSIDIAN Administration Centre. Enroll to track it inside your personal dashboard and receive updates as modules are released.
            </p>
          </div>
        )}

        <YouTubeReferenceSection
          heading="Recommended External Video References"
          subheading="Verified third-party YouTube tutorials complementing the modules and lessons in this course."
          videos={youtubeVideos.filter((v) => v.courseId === courseId)}
          bookmarks={bookmarks}
          onNavigate={onNavigate}
          onToggleBookmark={onToggleBookmark}
          onRecordWatched={onRecordWatched}
        />
      </div>
    </div>
  );
}
