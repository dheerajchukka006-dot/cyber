import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { RouteKey } from '../shared/types.ts';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { useUserData } from './hooks/useUserData.ts';
import { useYouTubeLibrary } from './hooks/useYouTubeLibrary.ts';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { PathsPage } from './pages/PathsPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { CourseDetailPage } from './pages/CourseDetailPage.tsx';
import { LessonPlayerPage } from './pages/LessonPlayerPage.tsx';
import { LabsPage } from './pages/LabsPage.tsx';
import { ChallengesPage } from './pages/ChallengesPage.tsx';
import { ExamsPage } from './pages/ExamsPage.tsx';
import { ExamSessionPage } from './pages/ExamSessionPage.tsx';
import { CertificationsPage } from './pages/CertificationsPage.tsx';
import { CareersPage, ResourcesPage } from './pages/CareersResourcesPages.tsx';
import { YouTubeHubPage } from './pages/YouTubeHubPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

function ObsidianShell() {
  const [route, setRoute] = useState<RouteKey>('home');
  const [param, setParam] = useState<string>('');
  const [secondary, setSecondary] = useState<string>('');
  const userData = useUserData();
  const youtubeLib = useYouTubeLibrary();

  const navigate = useCallback((nextRoute: RouteKey, nextParam?: string, nextSecondary?: string) => {
    setRoute(nextRoute);
    setParam(nextParam || '');
    setSecondary(nextSecondary || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const titles: Record<RouteKey, string> = {
      home: 'OBSIDIAN — The Digital Intelligence Experience',
      about: 'About — OBSIDIAN',
      paths: 'Learning Paths — OBSIDIAN',
      courses: 'Courses — OBSIDIAN',
      'course-detail': 'Course Syllabus — OBSIDIAN',
      lesson: 'Lesson — OBSIDIAN',
      labs: 'Practice Labs — OBSIDIAN',
      challenges: 'Challenges — OBSIDIAN',
      exams: 'Examination Centre — OBSIDIAN',
      'exam-session': 'Active Examination — OBSIDIAN',
      certifications: 'Certifications — OBSIDIAN',
      careers: 'Career Pathways — OBSIDIAN',
      resources: 'Resources — OBSIDIAN',
      youtube: 'YouTube Learning Hub — OBSIDIAN',
      contact: 'Contact — OBSIDIAN',
      auth: 'Sign In — OBSIDIAN',
      dashboard: 'Student Dashboard — OBSIDIAN',
      admin: 'Administration Centre — OBSIDIAN',
    };
    document.title = titles[route];
  }, [route]);

  const renderPage = () => {
    switch (route) {
      case 'about':
        return <AboutPage onNavigate={navigate} />;
      case 'paths':
        return (
          <PathsPage
            onNavigate={navigate}
            lessonProgress={userData.lessonProgress}
            youtubeVideos={youtubeLib.videos}
          />
        );
      case 'courses':
        return (
          <CoursesPage
            onNavigate={navigate}
            enrollments={userData.enrollments}
            bookmarks={userData.bookmarks}
            customCourses={userData.customCourses}
            onToggleBookmark={userData.toggleBookmark}
          />
        );
      case 'course-detail':
        return (
          <CourseDetailPage
            courseId={param}
            onNavigate={navigate}
            enrollments={userData.enrollments}
            lessonProgress={userData.lessonProgress}
            bookmarks={userData.bookmarks}
            customCourses={userData.customCourses}
            youtubeVideos={youtubeLib.videos}
            onEnroll={userData.enrollInCourse}
            onToggleBookmark={userData.toggleBookmark}
            onRecordWatched={youtubeLib.recordVideoWatched}
          />
        );
      case 'lesson':
        return (
          <LessonPlayerPage
            courseId={param}
            lessonId={secondary}
            onNavigate={navigate}
            lessonProgress={userData.lessonProgress}
            bookmarks={userData.bookmarks}
            youtubeVideos={youtubeLib.videos}
            onToggleComplete={userData.toggleLessonComplete}
            onToggleBookmark={userData.toggleBookmark}
            onRecordWatched={youtubeLib.recordVideoWatched}
          />
        );
      case 'labs':
        return (
          <LabsPage
            onNavigate={navigate}
            labProgress={userData.labProgress}
            onUpdateLabSteps={userData.updateLabSteps}
          />
        );
      case 'challenges':
        return (
          <ChallengesPage
            onNavigate={navigate}
            submissions={userData.challengeSubmissions}
            onChallengeSolved={userData.recordChallengeSolved}
          />
        );
      case 'exams':
        return <ExamsPage onNavigate={navigate} examAttempts={userData.examAttempts} />;
      case 'exam-session':
        return (
          <ExamSessionPage
            examId={param}
            onNavigate={navigate}
            onExamCompleted={userData.recordExamResult}
          />
        );
      case 'certifications':
        return <CertificationsPage onNavigate={navigate} certificates={userData.certificates} />;
      case 'careers':
        return <CareersPage onNavigate={navigate} />;
      case 'resources':
        return <ResourcesPage />;
      case 'youtube':
        return (
          <YouTubeHubPage
            channels={youtubeLib.channels}
            videos={youtubeLib.videos}
            watchHistory={youtubeLib.watchHistory}
            sourceMode={youtubeLib.sourceMode}
            loading={youtubeLib.loading}
            syncing={youtubeLib.syncing}
            bookmarks={userData.bookmarks}
            onNavigate={navigate}
            onToggleBookmark={userData.toggleBookmark}
            onRecordWatched={youtubeLib.recordVideoWatched}
            onSeedCatalog={youtubeLib.seedVerifiedCatalogToFirestore}
          />
        );
      case 'contact':
        return <ContactPage />;
      case 'auth':
        return <AuthPage onNavigate={navigate} />;
      case 'dashboard':
        return (
          <DashboardPage
            onNavigate={navigate}
            enrollments={userData.enrollments}
            lessonProgress={userData.lessonProgress}
            bookmarks={userData.bookmarks}
            labProgress={userData.labProgress}
            challengeSubmissions={userData.challengeSubmissions}
            examAttempts={userData.examAttempts}
            certificates={userData.certificates}
            notifications={userData.notifications}
            onMarkRead={userData.markNotificationRead}
            onDismissNotification={userData.dismissNotification}
            onToggleBookmark={userData.toggleBookmark}
          />
        );
      case 'admin':
        return (
          <AdminPage
            onNavigate={navigate}
            onSeedYouTubeCatalog={youtubeLib.seedVerifiedCatalogToFirestore}
            onYouTubeLibraryChanged={youtubeLib.refresh}
          />
        );
      case 'home':
      default:
        return <HomePage onNavigate={navigate} announcements={userData.announcements} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#101010] text-[#F2EBDD]">
      <Navbar currentRoute={route} onNavigate={navigate} />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${route}-${param}-${secondary}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <ObsidianShell />
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
