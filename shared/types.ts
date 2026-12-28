export type Difficulty = 'foundation' | 'intermediate' | 'advanced' | 'professional';

export type RouteKey =
  | 'home'
  | 'about'
  | 'paths'
  | 'courses'
  | 'course-detail'
  | 'lesson'
  | 'labs'
  | 'challenges'
  | 'exams'
  | 'exam-session'
  | 'certifications'
  | 'careers'
  | 'resources'
  | 'youtube'
  | 'contact'
  | 'auth'
  | 'dashboard'
  | 'admin';

export interface BlueprintLimits {
  readonly idPattern: RegExp;
  readonly maxId: number;
  readonly maxName: number;
  readonly maxTitle: number;
  readonly maxBio: number;
  readonly maxMessage: number;
  readonly maxSteps: number;
}

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS: BlueprintLimits = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  maxId: 128,
  maxName: 100,
  maxTitle: 140,
  maxBio: 400,
  maxMessage: 1500,
  maxSteps: 30,
};

export interface LessonItem {
  id: string;
  title: string;
  durationMinutes: number;
  summary: string;
  content: string[];
  codeExample?: {
    label: string;
    language: string;
    code: string;
  };
  keyTakeaways: string[];
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: LessonItem[];
}

export interface CourseDefinition {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  durationHours: number;
  instructor: string;
  instructorRole: string;
  visualSlot: 'hero' | 'datacenter' | 'forensics' | 'architecture' | 'exam' | 'emblem';
  objectives: string[];
  prerequisites: string[];
  modules: CourseModule[];
}

export interface LearningPathDefinition {
  id: string;
  tier: Difficulty;
  index: string;
  title: string;
  summary: string;
  objectives: string[];
  prerequisites: string[];
  estimatedWeeks: number;
  courseIds: string[];
  competencies: string[];
  recommendedExamId: string;
}

export interface LabStep {
  id: string;
  title: string;
  instruction: string;
  commandReference?: string;
  verificationNote: string;
}

export interface LabDefinition {
  id: string;
  title: string;
  domain: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  environmentNotice: string;
  objectives: string[];
  prerequisites: string[];
  steps: LabStep[];
  hints: string[];
  assessmentQuestion: string;
}

export interface ChallengeDefinition {
  id: string;
  title: string;
  domain: string;
  difficulty: Difficulty;
  points: number;
  prompt: string;
  artifactLabel: string;
  artifactContent: string;
  hint: string;
  answerFormat: string;
}

export interface PublicExamQuestion {
  id: string;
  topic: string;
  type: 'single' | 'multiple' | 'boolean';
  marks: number;
  prompt: string;
  options: { id: string; text: string }[];
}

export interface ExamDefinition {
  id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  durationMinutes: number;
  totalMarks: number;
  passPercentage: number;
  negativeMarking: number;
  topics: string[];
  questionCount: number;
  relatedPathId: string;
}

export interface GradedQuestionBreakdown {
  questionId: string;
  topic: string;
  prompt: string;
  selectedOptionIds: string[];
  correctOptionIds: string[];
  isCorrect: boolean;
  marksEarned: number;
  maxMarks: number;
  explanation: string;
}

export interface TopicPerformance {
  topic: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface ExamGradingResult {
  attemptId: string;
  examId: string;
  examTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  passPercentage: number;
  passed: boolean;
  durationSeconds: number;
  submittedAt: string;
  verificationHash: string;
  certificateCode?: string;
  topicBreakdown: TopicPerformance[];
  questions: GradedQuestionBreakdown[];
  recommendations: string[];
}

export interface CareerPathway {
  id: string;
  title: string;
  tier: Difficulty;
  summary: string;
  coreDomains: string[];
  recommendedPathId: string;
  certifications: string[];
  responsibilities: string[];
}

export interface ResourceItem {
  id: string;
  title: string;
  organization: string;
  category: string;
  summary: string;
  url: string;
}

export interface DomainItem {
  index: string;
  title: string;
  description: string;
  focusAreas: string[];
  courseCount: number;
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  targetCareer?: string;
  experienceLevel: Difficulty;
  notificationsEnabled: boolean;
  disabled: boolean;
  lastSeenAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  role: 'instructor' | 'administrator' | 'super_administrator';
  grantedBy: string;
  createdAt?: unknown;
}

export interface CustomCourseRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  durationHours: number;
  instructor: string;
  published: boolean;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  category: 'general' | 'curriculum' | 'examination' | 'maintenance';
  published: boolean;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlatformSettingRecord {
  id: string;
  key: string;
  siteNotice: string;
  defaultPassPercentage: number;
  enrollmentsOpen: boolean;
  published: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export type YouTubeCategory =
  | 'Cybersecurity Fundamentals & Networking'
  | 'Ethical Hacking & Penetration Testing'
  | 'Linux & Programming'
  | 'Web Security & OWASP'
  | 'SOC, Blue Team & Incident Response'
  | 'Cloud Security & DevSecOps';

export const YOUTUBE_CATEGORIES: YouTubeCategory[] = [
  'Cybersecurity Fundamentals & Networking',
  'Ethical Hacking & Penetration Testing',
  'Linux & Programming',
  'Web Security & OWASP',
  'SOC, Blue Team & Incident Response',
  'Cloud Security & DevSecOps',
];

export interface YouTubeChannelRecord {
  id: string;
  name: string;
  handle: string;
  channelUrl: string;
  logoUrl: string;
  category: YouTubeCategory;
  categories: YouTubeCategory[];
  difficulty: Difficulty;
  description: string;
  language: string;
  verified: boolean;
  featured: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface YouTubeVideoRecord {
  id: string;
  channelId: string;
  channelName: string;
  channelUrl: string;
  channelLogoUrl: string;
  youtubeVideoId: string;
  videoUrl: string;
  thumbnailUrl: string;
  title: string;
  description: string;
  whyUseful: string;
  category: YouTubeCategory;
  difficulty: Difficulty;
  language: string;
  topic: string;
  courseId: string;
  lessonId: string;
  linkVerified: boolean;
  verifiedAtIso: string;
  recommended: boolean;
  available: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface YouTubeWatchHistoryRecord {
  id: string;
  userId: string;
  videoId: string;
  youtubeVideoId: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  watchedAtIso?: string;
}

