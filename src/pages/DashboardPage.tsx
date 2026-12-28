import { useState } from 'react';
import { ArrowRight, Bell, Bookmark, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { COURSES, EXAMS, LABS, TOTAL_LESSON_COUNT } from '../../shared/curriculum.ts';
import type { Difficulty, RouteKey } from '../../shared/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { requestBrowserPushToken, uploadStorageFile } from '../lib/firebase.ts';
import type {
  BookmarkRecord,
  CertificateRecord,
  ChallengeSubmissionRecord,
  EnrollmentRecord,
  ExamAttemptRecord,
  LabProgressRecord,
  LessonProgressRecord,
  NotificationRecord,
} from '../hooks/useUserData.ts';

interface DashboardPageProps {
  onNavigate: (route: RouteKey, param?: string, secondary?: string) => void;
  enrollments: EnrollmentRecord[];
  lessonProgress: LessonProgressRecord[];
  bookmarks: BookmarkRecord[];
  labProgress: LabProgressRecord[];
  challengeSubmissions: ChallengeSubmissionRecord[];
  examAttempts: ExamAttemptRecord[];
  certificates: CertificateRecord[];
  notifications: NotificationRecord[];
  onMarkRead: (id: string, read: boolean) => Promise<void>;
  onDismissNotification: (id: string) => Promise<void>;
  onToggleBookmark: (itemType: BookmarkRecord['itemType'], itemId: string, title: string) => Promise<void>;
}

type StudentTab = 'overview' | 'learning' | 'bookmarks' | 'exams' | 'notifications' | 'profile';

export function DashboardPage({
  onNavigate,
  enrollments,
  lessonProgress,
  bookmarks,
  labProgress,
  challengeSubmissions,
  examAttempts,
  certificates,
  notifications,
  onMarkRead,
  onDismissNotification,
  onToggleBookmark,
}: DashboardPageProps) {
  const { user, profile, isAdmin, logout, updateProfileFields } = useAuth();
  const [tab, setTab] = useState<StudentTab>('overview');

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [targetCareer, setTargetCareer] = useState(profile?.targetCareer || 'SOC Analyst');
  const [experienceLevel, setExperienceLevel] = useState<Difficulty>(profile?.experienceLevel || 'foundation');
  const [notificationsEnabled, setNotificationsEnabled] = useState(profile?.notificationsEnabled ?? true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [pushNotice, setPushNotice] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  if (!user) {
    return (
      <div className="pt-32 pb-24 text-center px-6">
        <h1 className="font-display text-3xl text-[#F2EBDD] mb-4">Sign in to open your workspace</h1>
        <button
          type="button"
          onClick={() => onNavigate('auth')}
          className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const completedLessonsCount = lessonProgress.filter((p) => p.completed).length;
  const completedLabsCount = labProgress.filter((p) => p.status === 'completed').length;
  const challengePoints = challengeSubmissions.filter((s) => s.solved).reduce((sum, s) => sum + s.pointsAwarded, 0);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const overallPct = TOTAL_LESSON_COUNT > 0 ? Math.round((completedLessonsCount / TOTAL_LESSON_COUNT) * 100) : 0;

  const avgExam =
    examAttempts.length > 0
      ? Math.round(examAttempts.reduce((sum, a) => sum + a.percentage, 0) / examAttempts.length)
      : null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileNotice(null);
    try {
      await updateProfileFields({
        displayName: displayName || user.displayName || 'Student',
        bio,
        targetCareer,
        experienceLevel,
        notificationsEnabled,
      });
      setProfileNotice('Profile preferences saved.');
    } catch {
      setProfileNotice('Unable to save profile changes.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="pt-24 pb-24 bg-[#101010] text-[#F2EBDD] min-h-screen">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-3">
            <div className="surface-panel p-5 lg:sticky lg:top-24">
              <div className="pb-5 mb-5 border-b border-[#F2EBDD]/10">
                <p className="font-display text-2xl text-[#F2EBDD] truncate">
                  {profile?.displayName || user.displayName || 'Student'}
                </p>
                <p className="text-xs text-[#B8B0A3] truncate mt-0.5">{user.email}</p>
              </div>

              <nav className="space-y-1" aria-label="Student dashboard sections">
                {(
                  [
                    { id: 'overview', label: 'Overview' },
                    { id: 'learning', label: 'My Learning' },
                    { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})` },
                    { id: 'exams', label: 'Exams & Results' },
                    { id: 'notifications', label: `Notifications (${unreadCount})` },
                    { id: 'profile', label: 'Profile & Settings' },
                  ] as { id: StudentTab; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full text-left px-3.5 py-2.5 text-xs transition-colors cursor-pointer ${
                      tab === item.id
                        ? 'bg-[#292725] text-[#C7A875] font-semibold'
                        : 'text-[#B8B0A3] hover:text-[#F2EBDD] hover:bg-[#191817]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              <div className="mt-6 pt-5 border-t border-[#F2EBDD]/10 space-y-2">
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="w-full flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#C7A875] border border-[#C7A875]/40 hover:bg-[#C7A875] hover:text-[#101010] transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin Console
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    onNavigate('home');
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 text-xs text-[#B8B0A3] hover:text-[#F2EBDD] transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </aside>

          {/* Main Workspace */}
          <main className="lg:col-span-9 space-y-8">
            {tab === 'overview' ? (
              <>
                <div className="surface-panel p-8">
                  <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-2">Student Workspace</p>
                  <h1 className="font-display text-3xl lg:text-4xl font-medium">
                    Welcome back, {profile?.displayName || user.displayName || 'Practitioner'}.
                  </h1>
                  <p className="mt-2 text-sm text-[#B8B0A3]">
                    Target role: {profile?.targetCareer || 'SOC Analyst'} · Experience tier: {profile?.experienceLevel || 'foundation'}
                  </p>

                  <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-[#F2EBDD]/10 tabular-nums">
                    <div>
                      <p className="font-display text-3xl text-[#C7A875]">{enrollments.length}</p>
                      <p className="text-xs text-[#B8B0A3] mt-1">Enrolled Courses</p>
                    </div>
                    <div>
                      <p className="font-display text-3xl text-[#F2EBDD]">
                        {completedLessonsCount}/{TOTAL_LESSON_COUNT}
                      </p>
                      <p className="text-xs text-[#B8B0A3] mt-1">Lessons Completed ({overallPct}%)</p>
                    </div>
                    <div>
                      <p className="font-display text-3xl text-[#F2EBDD]">
                        {completedLabsCount}/{LABS.length}
                      </p>
                      <p className="text-xs text-[#B8B0A3] mt-1">Labs Completed</p>
                    </div>
                    <div>
                      <p className="font-display text-3xl text-[#C7A875]">{certificates.length}</p>
                      <p className="text-xs text-[#B8B0A3] mt-1">Certificates Earned</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="surface-panel p-7">
                    <h2 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Continue Learning</h2>
                    {enrollments.length === 0 ? (
                      <div>
                        <p className="text-sm text-[#B8B0A3] mb-5">
                          You have not enrolled in a course yet. Start with the Foundation Track to establish structured progress.
                        </p>
                        <button
                          type="button"
                          onClick={() => onNavigate('courses')}
                          className="btn-champagne px-5 py-2.5 text-xs font-semibold cursor-pointer"
                        >
                          Explore Courses
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#F2EBDD]/8">
                        {enrollments.slice(0, 4).map((enr) => {
                          const course = COURSES.find((c) => c.id === enr.courseId);
                          const total = course ? course.modules.reduce((s, m) => s + m.lessons.length, 0) : 0;
                          const done = lessonProgress.filter((p) => p.courseId === enr.courseId && p.completed).length;
                          return (
                            <div key={enr.id} className="py-3.5 flex items-center justify-between gap-4">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#F2EBDD] truncate">{enr.courseTitle}</p>
                                <p className="text-xs text-[#B8B0A3] tabular-nums">
                                  {total > 0 ? `${done}/${total} lessons complete` : 'Enrolled'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onNavigate('course-detail', enr.courseId)}
                                className="inline-flex items-center gap-1 text-xs text-[#C7A875] hover:text-[#F2EBDD] shrink-0 cursor-pointer"
                              >
                                Resume
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="surface-panel p-7">
                    <h2 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Assessment Summary</h2>
                    <div className="grid grid-cols-2 gap-6 pb-5 border-b border-[#F2EBDD]/10 tabular-nums">
                      <div>
                        <p className="font-display text-3xl text-[#C7A875]">{avgExam !== null ? `${avgExam}%` : '—'}</p>
                        <p className="text-xs text-[#B8B0A3] mt-1">Average Exam Score</p>
                      </div>
                      <div>
                        <p className="font-display text-3xl text-[#F2EBDD]">{challengePoints}</p>
                        <p className="text-xs text-[#B8B0A3] mt-1">Challenge Points</p>
                      </div>
                    </div>
                    <div className="pt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => onNavigate('exams')}
                        className="px-4 py-2 text-xs font-semibold border border-[#C7A875]/45 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors cursor-pointer"
                      >
                        Take an Exam
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('challenges')}
                        className="px-4 py-2 text-xs border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
                      >
                        Open Challenges
                      </button>
                    </div>
                  </div>
                </div>

                <div className="surface-panel p-7">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xs font-semibold tracking-wider text-[#F2EBDD]">Available Examinations</h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('certifications')}
                      className="text-xs text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
                    >
                      View Certificates
                    </button>
                  </div>
                  <div className="divide-y divide-[#F2EBDD]/8">
                    {EXAMS.slice(0, 3).map((exam) => (
                      <div key={exam.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm text-[#F2EBDD]">{exam.title}</p>
                          <p className="text-xs text-[#B8B0A3] tabular-nums">
                            {exam.durationMinutes} min · Pass {exam.passPercentage}%
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('exam-session', exam.id)}
                          className="text-xs text-[#C7A875] hover:text-[#F2EBDD] shrink-0 cursor-pointer"
                        >
                          Start
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            {tab === 'learning' ? (
              <div className="surface-panel p-8">
                <h1 className="font-display text-3xl font-medium mb-6">My Learning</h1>
                {enrollments.length === 0 ? (
                  <p className="text-sm text-[#B8B0A3]">No active enrollments yet. Visit the Course Library to begin.</p>
                ) : (
                  <div className="space-y-4">
                    {enrollments.map((enr) => {
                      const course = COURSES.find((c) => c.id === enr.courseId);
                      const total = course ? course.modules.reduce((s, m) => s + m.lessons.length, 0) : 0;
                      const done = lessonProgress.filter((p) => p.courseId === enr.courseId && p.completed).length;
                      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                      return (
                        <div key={enr.id} className="border border-[#F2EBDD]/10 bg-[#101010] p-5">
                          <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                            <div>
                              <h2 className="font-display text-2xl text-[#F2EBDD]">{enr.courseTitle}</h2>
                              <p className="text-xs text-[#B8B0A3] tabular-nums">
                                {total > 0 ? `${done} / ${total} lessons completed (${pct}%)` : 'Enrolled'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onNavigate('course-detail', enr.courseId)}
                              className="btn-champagne px-5 py-2 text-xs font-semibold cursor-pointer"
                            >
                              Resume Course
                            </button>
                          </div>
                          {total > 0 ? (
                            <div className="h-1.5 w-full bg-[#292725]">
                              <div className="h-full bg-[#C7A875]" style={{ width: `${pct}%` }} />
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}

            {tab === 'bookmarks' ? (
              <div className="surface-panel p-8">
                <h1 className="font-display text-3xl font-medium mb-6">Saved Bookmarks</h1>
                {bookmarks.length === 0 ? (
                  <p className="text-sm text-[#B8B0A3]">No saved courses or lessons yet.</p>
                ) : (
                  <div className="divide-y divide-[#F2EBDD]/10">
                    {bookmarks.map((bm) => {
                      const labelMap: Record<BookmarkRecord['itemType'], string> = {
                        course: 'Course',
                        lesson: 'Lesson',
                        lab: 'Practice Lab',
                        path: 'Learning Path',
                        challenge: 'Challenge',
                        youtube_video: 'YouTube Video Reference',
                        youtube_channel: 'YouTube Channel',
                      };
                      const isYouTube = bm.itemType === 'youtube_video' || bm.itemType === 'youtube_channel';
                      return (
                        <div key={bm.id} className="py-4 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <Bookmark className="h-4 w-4 text-[#C7A875] shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm text-[#F2EBDD] truncate">{bm.title}</p>
                              <p className="text-xs text-[#B8B0A3]">{labelMap[bm.itemType]}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            {isYouTube ? (
                              <button
                                type="button"
                                onClick={() => onNavigate('youtube')}
                                className="text-xs text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
                              >
                                Open Hub
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => void onToggleBookmark(bm.itemType, bm.itemId, bm.title)}
                              className="text-xs text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}

            {tab === 'exams' ? (
              <div className="surface-panel p-8">
                <h1 className="font-display text-3xl font-medium mb-6">Examination History</h1>
                {examAttempts.length === 0 ? (
                  <div>
                    <p className="text-sm text-[#B8B0A3] mb-5">No examination attempts recorded yet.</p>
                    <button
                      type="button"
                      onClick={() => onNavigate('exams')}
                      className="btn-champagne px-5 py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      Open Examination Centre
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#F2EBDD]/10 text-xs text-[#B8B0A3]">
                        <tr>
                          <th className="py-3 pr-4">Exam</th>
                          <th className="py-3 pr-4 text-right">Score</th>
                          <th className="py-3 pr-4 text-right">Percent</th>
                          <th className="py-3">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F2EBDD]/8 tabular-nums">
                        {examAttempts.map((a) => (
                          <tr key={a.id}>
                            <td className="py-3.5 pr-4 text-[#F2EBDD]">{a.examTitle}</td>
                            <td className="py-3.5 pr-4 text-right text-[#B8B0A3]">
                              {a.score}/{a.totalMarks}
                            </td>
                            <td className="py-3.5 pr-4 text-right text-[#C7A875]">{a.percentage}%</td>
                            <td className="py-3.5">{a.passed ? 'Passed' : 'Not Passed'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}

            {tab === 'notifications' ? (
              <div className="surface-panel p-8">
                <h1 className="font-display text-3xl font-medium mb-6">Notifications</h1>
                {notifications.length === 0 ? (
                  <p className="text-sm text-[#B8B0A3]">No notifications at this time.</p>
                ) : (
                  <div className="divide-y divide-[#F2EBDD]/10">
                    {notifications.map((n) => (
                      <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${n.read ? 'text-[#B8B0A3]/50' : 'text-[#C7A875]'}`} />
                          <div>
                            <p className={`text-sm ${n.read ? 'text-[#B8B0A3]' : 'text-[#F2EBDD] font-medium'}`}>
                              {n.title}
                            </p>
                            <p className="text-xs text-[#B8B0A3] mt-0.5">{n.message}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => void onMarkRead(n.id, !n.read)}
                            className="text-xs text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
                          >
                            {n.read ? 'Mark Unread' : 'Mark Read'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDismissNotification(n.id)}
                            aria-label="Delete notification"
                            className="text-[#B8B0A3]/60 hover:text-[#F2EBDD] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-8 pt-6 border-t border-[#F2EBDD]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-[#B8B0A3]">
                    {pushNotice || 'Optionally enable browser push delivery where supported by your browser.'}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await requestBrowserPushToken();
                      setPushNotice(res.note);
                    }}
                    className="px-4 py-2 text-xs font-semibold border border-[#C7A875]/45 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enable Push Alerts
                  </button>
                </div>
              </div>
            ) : null}

            {tab === 'profile' ? (
              <form onSubmit={(e) => void handleSaveProfile(e)} className="surface-panel p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h1 className="font-display text-3xl font-medium">Profile & Settings</h1>
                  <label className="px-4 py-2 text-xs font-semibold border border-[#C7A875]/45 text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors cursor-pointer whitespace-nowrap">
                    {uploadingAvatar ? 'Uploading...' : 'Upload Profile Image'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="sr-only"
                      disabled={uploadingAvatar}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingAvatar(true);
                        setProfileNotice(null);
                        try {
                          const url = await uploadStorageFile(
                            `users/${user.uid}/profile/avatar_${Date.now()}`,
                            file,
                            { maxBytes: 2 * 1024 * 1024, allowedPrefixes: ['image/'] },
                          );
                          await updateProfileFields({
                            displayName: displayName || user.displayName || 'Student',
                            photoURL: url,
                            bio,
                            targetCareer,
                            experienceLevel,
                            notificationsEnabled,
                          });
                          setProfileNotice('Profile image uploaded via Firebase Storage.');
                        } catch (err) {
                          setProfileNotice(err instanceof Error ? err.message : 'Upload failed.');
                        } finally {
                          setUploadingAvatar(false);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="prof-name" className="block text-xs text-[#B8B0A3] mb-2">Display Name</label>
                    <input
                      id="prof-name"
                      maxLength={100}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-career" className="block text-xs text-[#B8B0A3] mb-2">Target Career Role</label>
                    <input
                      id="prof-career"
                      maxLength={80}
                      value={targetCareer}
                      onChange={(e) => setTargetCareer(e.target.value)}
                      className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="prof-level" className="block text-xs text-[#B8B0A3] mb-2">Current Level</label>
                  <select
                    id="prof-level"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as Difficulty)}
                    className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                  >
                    <option value="foundation">Foundation</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="professional">Professional</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-bio" className="block text-xs text-[#B8B0A3] mb-2">Bio</label>
                  <textarea
                    id="prof-bio"
                    maxLength={400}
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                  />
                </div>

                <label className="flex items-center gap-3 text-sm text-[#B8B0A3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationsEnabled}
                    onChange={(e) => setNotificationsEnabled(e.target.checked)}
                    className="accent-[#C7A875]"
                  />
                  Receive in-app learning and examination notifications
                </label>

                {profileNotice ? <p className="text-xs text-[#C7A875]">{profileNotice}</p> : null}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
