import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Search } from 'lucide-react';
import { COURSES } from '../../shared/curriculum.ts';
import type { CustomCourseRecord, Difficulty, RouteKey } from '../../shared/types.ts';
import type { BookmarkRecord, EnrollmentRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface CoursesPageProps {
  onNavigate: (route: RouteKey, param?: string) => void;
  enrollments: EnrollmentRecord[];
  bookmarks: BookmarkRecord[];
  customCourses: CustomCourseRecord[];
  onToggleBookmark: (itemType: BookmarkRecord['itemType'], itemId: string, title: string) => Promise<void>;
}

const DIFFICULTIES: ('all' | Difficulty)[] = ['all', 'foundation', 'intermediate', 'advanced', 'professional'];

export function CoursesPage({
  onNavigate,
  enrollments,
  bookmarks,
  customCourses,
  onToggleBookmark,
}: CoursesPageProps) {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all');
  const [category, setCategory] = useState('all');
  const [sortBy, setSortBy] = useState<'title' | 'duration'>('title');

  const allCourses = useMemo(() => {
    const merged = [
      ...COURSES.map((c) => ({
        id: c.id,
        title: c.title,
        subtitle: c.subtitle,
        category: c.category,
        difficulty: c.difficulty,
        durationHours: c.durationHours,
        instructor: c.instructor,
        isCustom: false,
      })),
      ...customCourses
        .filter((cc) => !COURSES.some((c) => c.id === cc.id))
        .map((cc) => ({
          id: cc.id,
          title: cc.title,
          subtitle: cc.description.slice(0, 140),
          category: cc.category,
          difficulty: cc.difficulty,
          durationHours: cc.durationHours,
          instructor: cc.instructor,
          isCustom: true,
        })),
    ];
    return merged;
  }, [customCourses]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(allCourses.map((c) => c.category))).sort()],
    [allCourses],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCourses
      .filter((c) => {
        if (difficulty !== 'all' && c.difficulty !== difficulty) return false;
        if (category !== 'all' && c.category !== category) return false;
        if (q && !`${c.title} ${c.subtitle} ${c.category} ${c.instructor}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (sortBy === 'duration' ? a.durationHours - b.durationHours : a.title.localeCompare(b.title)));
  }, [allCourses, search, difficulty, category, sortBy]);

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));
  const bookmarkedIds = new Set(bookmarks.filter((b) => b.itemType === 'course').map((b) => b.itemId));

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="max-w-3xl mb-12">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Course Library</p>
          <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
            Structured cybersecurity courses.
          </h1>
          <p className="mt-4 text-[15px] text-[#B8B0A3]">
            Search across domains, filter by proficiency tier, and synchronize your enrollments and bookmarks across devices.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="surface-panel p-5 mb-10 flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#B8B0A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses, domains, or instructors"
              aria-label="Search courses"
              className="w-full bg-[#101010] border border-[#F2EBDD]/15 pl-10 pr-4 py-2.5 text-sm text-[#F2EBDD] placeholder:text-[#B8B0A3]/60 focus:border-[#C7A875] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center border border-[#F2EBDD]/12 bg-[#101010] p-1">
              {DIFFICULTIES.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`px-3 py-1.5 text-xs capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    difficulty === lvl ? 'bg-[#292725] text-[#C7A875] font-medium' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2 text-xs text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'title' | 'duration')}
              aria-label="Sort courses"
              className="bg-[#101010] border border-[#F2EBDD]/15 px-3 py-2 text-xs text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
            >
              <option value="title">Sort: Title</option>
              <option value="duration">Sort: Duration</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="surface-panel p-14 text-center">
            <p className="font-display text-2xl text-[#F2EBDD]">No matching courses found</p>
            <p className="mt-2 text-sm text-[#B8B0A3]">Adjust your search terms or reset filters to view the full library.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDifficulty('all');
                setCategory('all');
              }}
              className="mt-6 px-5 py-2.5 text-xs font-semibold border border-[#C7A875]/45 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course) => {
              const isEnrolled = enrolledIds.has(course.id);
              const isSaved = bookmarkedIds.has(course.id);
              return (
                <article
                  key={course.id}
                  className="surface-panel p-7 flex flex-col justify-between hover:border-[#C7A875]/45 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8B0A3] tabular-nums">
                        <span className="capitalize text-[#C7A875]">{course.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.durationHours}h</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.category}</span>
                      </div>
                      {user ? (
                        <button
                          type="button"
                          onClick={() => void onToggleBookmark('course', course.id, course.title)}
                          aria-label={isSaved ? 'Remove bookmark' : 'Bookmark course'}
                          className={`p-1 transition-colors cursor-pointer ${
                            isSaved ? 'text-[#C7A875]' : 'text-[#B8B0A3]/60 hover:text-[#F2EBDD]'
                          }`}
                        >
                          <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                      ) : null}
                    </div>

                    <h2 className="font-display text-2xl font-medium leading-snug text-[#F2EBDD] mb-3">
                      {course.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#B8B0A3]">{course.subtitle}</p>
                  </div>

                  <div className="mt-8 pt-5 border-t border-[#F2EBDD]/8 flex items-center justify-between gap-3">
                    <span className="text-xs text-[#B8B0A3] truncate">
                      {isEnrolled ? 'Enrolled' : course.instructor}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('course-detail', course.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C7A875] hover:text-[#F2EBDD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {course.isCustom ? 'Overview' : isEnrolled ? 'Resume' : 'Inspect'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
