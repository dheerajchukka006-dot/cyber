import { ArrowRight } from 'lucide-react';
import { COURSES, EXAMS, LEARNING_PATHS } from '../../shared/curriculum.ts';
import type { RouteKey, YouTubeVideoRecord } from '../../shared/types.ts';
import type { LessonProgressRecord } from '../hooks/useUserData.ts';

interface PathsPageProps {
  onNavigate: (route: RouteKey, param?: string, secondary?: string) => void;
  lessonProgress: LessonProgressRecord[];
  youtubeVideos: YouTubeVideoRecord[];
}

export function PathsPage({ onNavigate, lessonProgress, youtubeVideos }: PathsPageProps) {
  const completedSet = new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId));

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="max-w-3xl mb-16">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Learning Roadmaps</p>
          <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
            Four progressive tiers of cybersecurity mastery.
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-[#B8B0A3]">
            Follow a sequenced pathway from foundational systems fluency to enterprise security architecture, complete with prerequisites, core courses, and capstone examinations.
          </p>
        </div>

        <div className="space-y-10">
          {LEARNING_PATHS.map((path) => {
            const pathCourses = COURSES.filter((c) => path.courseIds.includes(c.id));
            const totalLessons = pathCourses.reduce(
              (acc, c) => acc + c.modules.reduce((mAcc, m) => mAcc + m.lessons.length, 0),
              0,
            );
            const completedLessons = pathCourses.reduce(
              (acc, c) =>
                acc +
                c.modules.reduce(
                  (mAcc, m) => mAcc + m.lessons.filter((l) => completedSet.has(l.id)).length,
                  0,
                ),
              0,
            );
            const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
            const exam = EXAMS.find((e) => e.id === path.recommendedExamId);

            return (
              <section key={path.id} className="surface-panel p-8 lg:p-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                  <div className="lg:col-span-5">
                    <div className="flex items-center gap-3 text-xs text-[#B8B0A3] mb-3 tabular-nums">
                      <span className="font-mono text-[#C7A875]">{path.index}.</span>
                      <span className="capitalize">{path.tier}</span>
                      <span aria-hidden="true">·</span>
                      <span>{path.estimatedWeeks} weeks</span>
                    </div>
                    <h2 className="font-display text-3xl lg:text-4xl font-medium text-[#F2EBDD]">
                      {path.title}
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-[#B8B0A3]">{path.summary}</p>

                    <div className="mt-6">
                      <div className="flex items-center justify-between text-xs mb-2 tabular-nums">
                        <span className="text-[#B8B0A3]">Track Completion</span>
                        <span className="text-[#C7A875]">
                          {completedLessons} / {totalLessons} lessons ({percent}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#292725] overflow-hidden">
                        <div
                          className="h-full bg-[#C7A875] transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-6 pt-5 border-t border-[#F2EBDD]/8 text-xs text-[#B8B0A3]">
                      <span className="text-[#F2EBDD] font-medium block mb-1.5">Prerequisites</span>
                      {path.prerequisites.join(' · ')}
                    </div>
                  </div>

                  <div className="lg:col-span-7 flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">
                        Included Courses
                      </h3>
                      <div className="divide-y divide-[#F2EBDD]/10 border-t border-b border-[#F2EBDD]/10">
                        {pathCourses.map((course) => (
                          <div
                            key={course.id}
                            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#F2EBDD]">{course.title}</p>
                              <p className="text-xs text-[#B8B0A3] mt-0.5 tabular-nums">
                                {course.category} · {course.durationHours}h · {course.instructor}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onNavigate('course-detail', course.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C7A875] hover:text-[#F2EBDD] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Open Course
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mt-6 mb-3">
                        Core Objectives
                      </h3>
                      <ul className="space-y-2 text-sm text-[#B8B0A3]">
                        {path.objectives.map((obj) => (
                          <li key={obj}>{obj}</li>
                        ))}
                      </ul>

                      {(() => {
                        const matched = youtubeVideos
                          .filter((v) => path.courseIds.includes(v.courseId))
                          .slice(0, 3);
                        if (matched.length === 0) return null;
                        return (
                          <div className="mt-6 pt-5 border-t border-[#F2EBDD]/8">
                            <div className="flex items-center justify-between gap-3 mb-2.5">
                              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C7A875]">
                                External YouTube References
                              </h3>
                              <button
                                type="button"
                                onClick={() => onNavigate('youtube')}
                                className="text-[11px] text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
                              >
                                View Hub →
                              </button>
                            </div>
                            <ul className="space-y-1.5 text-xs text-[#B8B0A3]">
                              {matched.map((vid) => (
                                <li key={vid.id} className="flex items-baseline justify-between gap-3">
                                  <a
                                    href={vid.videoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#F2EBDD]/90 hover:text-[#C7A875] truncate"
                                  >
                                    {vid.title}
                                  </a>
                                  <span className="text-[#80664A] shrink-0 whitespace-nowrap">
                                    {vid.channelName}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })()}
                    </div>

                    {exam ? (
                      <div className="mt-8 pt-5 border-t border-[#F2EBDD]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="text-xs text-[#B8B0A3]">
                          Recommended Assessment:{' '}
                          <span className="text-[#F2EBDD] font-medium">{exam.title}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('exams')}
                          className="px-5 py-2.5 text-xs font-semibold tracking-wider border border-[#C7A875]/45 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Go to Exam Centre
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
