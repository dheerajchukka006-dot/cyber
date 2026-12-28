import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import {
  CAREER_PATHWAYS,
  COURSES,
  CYBER_DOMAINS,
  EXAMS,
  LABS,
  LEARNING_PATHS,
  TOTAL_LESSON_COUNT,
} from '../../shared/curriculum.ts';
import type { AnnouncementRecord, RouteKey } from '../../shared/types.ts';
import { ArchitecturalImage } from '../components/ArchitecturalImage.tsx';
import { HeroAtmosphereCanvas } from '../components/HeroAtmosphereCanvas.tsx';

interface HomePageProps {
  onNavigate: (route: RouteKey, param?: string) => void;
  announcements: AnnouncementRecord[];
}

interface CurriculumSummary {
  learningPaths: number;
  courses: number;
  lessons: number;
  labs: number;
  challenges: number;
  exams: number;
}

export function HomePage({ onNavigate, announcements }: HomePageProps) {
  const [activePathIndex, setActivePathIndex] = useState(0);
  const [summary, setSummary] = useState<CurriculumSummary>({
    learningPaths: LEARNING_PATHS.length,
    courses: COURSES.length,
    lessons: TOTAL_LESSON_COUNT,
    labs: LABS.length,
    challenges: 6,
    exams: EXAMS.length,
  });

  useEffect(() => {
    let active = true;
    fetch('/api/platform/summary')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.courses === 'number') {
          setSummary(data);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const activePath = LEARNING_PATHS[activePathIndex];

  return (
    <div className="bg-[#101010] text-[#F2EBDD]">
      {/* 1. CINEMATIC HERO */}
      <section className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 z-0">
          <ArchitecturalImage
            slot="hero"
            alt="Monumental dark obsidian architectural interior with champagne-gold light beams"
            eager
            className="h-full w-full"
            overlayClassName="bg-gradient-to-t from-[#101010] via-[#101010]/45 to-[#101010]/60"
          />
        </div>
        <HeroAtmosphereCanvas />

        <div className="h-20" />

        <div className="relative z-20 mx-auto max-w-[1360px] w-full px-6 lg:px-10 py-14 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-6">
              The Digital Intelligence Experience
            </p>
            <h1 className="font-display text-[clamp(3.2rem,8.5vw,7.25rem)] font-medium leading-[0.94] tracking-[0.06em] text-[#F2EBDD]">
              OBSIDIAN
            </h1>
            <p className="mt-6 font-display text-[clamp(1.35rem,2.6vw,2.1rem)] font-normal leading-snug text-[#F2EBDD]/92 max-w-2xl">
              Understand the threat. Master the technology. Protect the future.
            </p>
            <p className="mt-6 text-[15px] leading-relaxed text-[#B8B0A3] max-w-xl">
              A structured cybersecurity learning ecosystem designed to transform curious beginners into capable security professionals through guided learning, hands-on practice, and measurable progress.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('paths')}
                className="btn-champagne inline-flex items-center gap-2.5 px-7 py-3.5 text-xs font-semibold tracking-wider whitespace-nowrap cursor-pointer"
              >
                Explore Learning Paths
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex items-center justify-center px-7 py-3.5 text-xs font-semibold tracking-wider text-[#F2EBDD] border border-[#F2EBDD]/25 hover:border-[#C7A875] hover:text-[#C7A875] transition-colors whitespace-nowrap cursor-pointer"
              >
                Enter the Platform
              </button>
            </div>
          </motion.div>
        </div>

        <div className="relative z-20 mx-auto max-w-[1360px] w-full px-6 lg:px-10 pb-8 flex items-end justify-between gap-6">
          <div className="hidden sm:flex items-center gap-6 text-xs text-[#B8B0A3] tabular-nums">
            <span>{summary.learningPaths} Structured Tracks</span>
            <span aria-hidden="true" className="text-[#80664A]">/</span>
            <span>{summary.courses} Courses</span>
            <span aria-hidden="true" className="text-[#80664A]">/</span>
            <span>{summary.labs} Authorized Labs</span>
            <span aria-hidden="true" className="text-[#80664A]">/</span>
            <span>{summary.exams} Proctored Exams</span>
          </div>
          <a
            href="#institution"
            className="inline-flex items-center gap-2 text-xs text-[#B8B0A3] hover:text-[#C7A875] transition-colors"
          >
            Scroll to explore
            <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
          </a>
        </div>
      </section>

      {/* Live Announcements strip only when real published announcements exist */}
      {announcements.length > 0 ? (
        <section className="border-y border-[#F2EBDD]/10 bg-[#191817]">
          <div className="mx-auto max-w-[1360px] px-6 lg:px-10 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3 text-[#F2EBDD]">
              <span className="text-[#C7A875] font-semibold">Announcement</span>
              <span aria-hidden="true" className="text-[#80664A]">·</span>
              <span className="font-medium">{announcements[0].title}</span>
              <span className="hidden md:inline text-[#B8B0A3]">{announcements[0].body}</span>
            </div>
          </div>
        </section>
      ) : null}

      {/* 2. INSTITUTION INTRODUCTION */}
      <section id="institution" className="mx-auto max-w-[1360px] px-6 lg:px-10 py-24 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-4">
                The Institution
              </p>
              <h2 className="font-display text-[clamp(2.1rem,4vw,3.35rem)] font-medium leading-[1.08] text-[#F2EBDD]">
                Discipline over noise. Rigor over spectacle.
              </h2>
              <p className="mt-6 text-[15px] leading-[1.75] text-[#B8B0A3] max-w-prose">
                Modern cybersecurity education is crowded with fragmented tutorials and superficial shortcuts. OBSIDIAN replaces improvisation with an architectural curriculum—pairing first-principles theory, authorized practice labs, and server-verified examinations inside one cohesive platform.
              </p>
            </div>
            <div className="mt-10 pt-8 border-t border-[#F2EBDD]/10">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#C7A875] hover:text-[#F2EBDD] transition-colors cursor-pointer"
              >
                Read the Institutional Manifesto
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ArchitecturalImage
              slot="datacenter"
              alt="Symmetrical underground data center corridor with obsidian monoliths and warm champagne-gold lighting"
              className="w-full h-[360px] lg:h-full min-h-[420px] border border-[#F2EBDD]/10"
              overlayClassName="bg-gradient-to-t from-[#101010]/65 via-transparent to-transparent"
            />
          </div>
        </div>
      </section>

      {/* 3. CYBERSECURITY DOMAINS */}
      <section className="border-t border-[#F2EBDD]/8 bg-[#141312]">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10 py-24 lg:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-3">
                Core Curriculum Domains
              </p>
              <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.1] text-[#F2EBDD]">
                Five pillars of defensive mastery
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="text-xs font-semibold tracking-wider text-[#C7A875] hover:text-[#F2EBDD] transition-colors inline-flex items-center gap-2 shrink-0 cursor-pointer"
            >
              Browse All Courses
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#F2EBDD]/10 border-t border-b border-[#F2EBDD]/10">
            {CYBER_DOMAINS.map((domain) => (
              <div
                key={domain.index}
                className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start hover:bg-[#191817]/70 transition-colors px-2 -mx-2"
              >
                <span className="md:col-span-1 font-mono text-sm text-[#C7A875] tabular-nums">
                  {domain.index}.
                </span>
                <h3 className="md:col-span-4 font-display text-2xl font-medium text-[#F2EBDD]">
                  {domain.title}
                </h3>
                <p className="md:col-span-5 text-sm leading-relaxed text-[#B8B0A3]">
                  {domain.description}
                </p>
                <div className="md:col-span-2 md:text-right text-xs text-[#80664A] tabular-nums">
                  {domain.courseCount} {domain.courseCount === 1 ? 'Course' : 'Courses'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE LEARNING PATHWAYS */}
      <section className="mx-auto max-w-[1360px] px-6 lg:px-10 py-24 lg:py-32">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-3">
            Guided Roadmaps
          </p>
          <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.1] text-[#F2EBDD]">
            From first principles to architectural command
          </h2>
        </div>

        <div className="flex flex-wrap border-b border-[#F2EBDD]/12 mb-12 gap-2">
          {LEARNING_PATHS.map((path, idx) => {
            const active = idx === activePathIndex;
            return (
              <button
                key={path.id}
                type="button"
                onClick={() => setActivePathIndex(idx)}
                className={`relative px-5 py-3.5 text-xs font-semibold tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#C7A875]' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
                }`}
              >
                {path.index}. {path.title}
                {active ? (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#C7A875]" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 text-xs text-[#B8B0A3] mb-4 tabular-nums">
                <span className="capitalize text-[#C7A875]">{activePath.tier} Tier</span>
                <span aria-hidden="true">·</span>
                <span>{activePath.estimatedWeeks} Weeks Estimated</span>
                <span aria-hidden="true">·</span>
                <span>{activePath.courseIds.length} Core Courses</span>
              </div>
              <h3 className="font-display text-3xl lg:text-4xl font-medium text-[#F2EBDD] mb-4">
                {activePath.title}
              </h3>
              <p className="text-[15px] leading-relaxed text-[#B8B0A3] mb-8">
                {activePath.summary}
              </p>

              <h4 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">
                Learning Objectives
              </h4>
              <ul className="space-y-3 text-sm text-[#B8B0A3]">
                {activePath.objectives.map((obj) => (
                  <li key={obj} className="pb-3 border-b border-[#F2EBDD]/8 last:border-b-0">
                    {obj}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('paths')}
                className="btn-champagne inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold tracking-wider cursor-pointer"
              >
                Open Full Roadmap
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="inline-flex items-center px-6 py-3 text-xs font-semibold tracking-wider text-[#F2EBDD] border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
              >
                Inspect Courses
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ArchitecturalImage
              slot="architecture"
              alt="Smoked obsidian glass planes interlaced with brushed champagne-gold rods"
              className="w-full h-[340px] lg:h-full min-h-[380px] border border-[#F2EBDD]/10"
            />
          </div>
        </div>
      </section>

      {/* 5. FEATURED COURSES */}
      <section className="border-t border-[#F2EBDD]/8 bg-[#141312]">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10 py-24 lg:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-3">
                Featured Curriculum
              </p>
              <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.1] text-[#F2EBDD]">
                Structured courses engineered for mastery
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="text-xs font-semibold tracking-wider text-[#C7A875] hover:text-[#F2EBDD] transition-colors inline-flex items-center gap-2 shrink-0 cursor-pointer"
            >
              View Complete Catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {COURSES.slice(0, 3).map((course) => (
              <article
                key={course.id}
                className="surface-panel flex flex-col justify-between p-7 hover:border-[#C7A875]/45 transition-colors cursor-pointer"
                onClick={() => onNavigate('course-detail', course.id)}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#B8B0A3] mb-4 tabular-nums">
                    <span className="capitalize text-[#C7A875]">{course.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.durationHours} Hours</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.category}</span>
                  </div>
                  <h3 className="font-display text-2xl font-medium leading-snug text-[#F2EBDD] mb-3">
                    {course.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#B8B0A3]">{course.subtitle}</p>
                </div>

                <div className="mt-8 pt-5 border-t border-[#F2EBDD]/8 flex items-center justify-between text-xs">
                  <span className="text-[#B8B0A3]">{course.instructor}</span>
                  <span className="text-[#C7A875] inline-flex items-center gap-1 font-medium">
                    Inspect
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. PRACTICAL LABS & CHALLENGES */}
      <section className="mx-auto max-w-[1360px] px-6 lg:px-10 py-24 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          <div className="lg:col-span-6">
            <ArchitecturalImage
              slot="forensics"
              alt="Minimalist digital forensics research studio with dark slate table and warm lighting"
              className="w-full h-[340px] lg:h-full min-h-[400px] border border-[#F2EBDD]/10"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-3">
                Applied Laboratories
              </p>
              <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.1] text-[#F2EBDD]">
                Authorized practice across real defensive workflows
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-[#B8B0A3]">
                Theory turns permanent through deliberate execution. Every lab and analytical challenge operates strictly within owned, isolated, or explicitly authorized contexts—covering Linux hardening, HTTP headers, authentication log triage, integrity verification, and incident response.
              </p>
            </div>

            <div className="mt-10 divide-y divide-[#F2EBDD]/8 border-t border-[#F2EBDD]/10">
              {LABS.slice(0, 3).map((lab) => (
                <div key={lab.id} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#F2EBDD]">{lab.title}</p>
                    <p className="text-xs text-[#B8B0A3] mt-0.5 tabular-nums">
                      {lab.domain} · {lab.estimatedMinutes} min
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('labs')}
                    className="text-xs text-[#C7A875] hover:text-[#F2EBDD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Lab
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('labs')}
                className="btn-champagne px-6 py-3 text-xs font-semibold tracking-wider cursor-pointer"
              >
                Explore Practice Labs
              </button>
              <button
                type="button"
                onClick={() => onNavigate('challenges')}
                className="px-6 py-3 text-xs font-semibold tracking-wider text-[#F2EBDD] border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
              >
                View Challenges
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. EXAMINATION CHAMBER & CERTIFICATIONS */}
      <section className="relative overflow-hidden border-t border-[#F2EBDD]/8">
        <div className="absolute inset-0">
          <ArchitecturalImage
            slot="exam"
            alt="Minimalist dark travertine symposium and examination chamber with warm recessed lighting"
            className="h-full w-full"
            overlayClassName="bg-[#101010]/78"
          />
        </div>
        <div className="relative z-10 mx-auto max-w-[1360px] px-6 lg:px-10 py-24 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-3">
                Assessment & Verification
              </p>
              <h2 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.08] text-[#F2EBDD]">
                Timed examinations graded strictly on the server
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-[#B8B0A3] max-w-2xl">
                Answer keys never reach the browser. Every examination runs on a signed server session with countdown enforcement, question palettes, mark-for-review controls, and optional negative marking. Passing attempts earn cryptographically signed OBSIDIAN certificates verifiable at any time.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('exams')}
                  className="btn-champagne px-6 py-3 text-xs font-semibold tracking-wider cursor-pointer"
                >
                  Visit Examination Centre
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('certifications')}
                  className="px-6 py-3 text-xs font-semibold tracking-wider text-[#F2EBDD] border border-[#F2EBDD]/25 hover:border-[#C7A875] transition-colors cursor-pointer"
                >
                  Verify a Certificate
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <ArchitecturalImage
                slot="emblem"
                alt="Engraved matte black obsidian stone seal with champagne-gold geometric inlay"
                className="w-64 h-64 sm:w-72 sm:h-72 border border-[#C7A875]/35"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 8. CAREER PATHWAYS & REAL CATALOG FIGURES */}
      <section className="mx-auto max-w-[1360px] px-6 lg:px-10 py-24 lg:py-28">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 pb-20 border-b border-[#F2EBDD]/10 tabular-nums">
          <div>
            <p className="font-display text-4xl lg:text-5xl font-medium text-[#C7A875]">{summary.learningPaths}</p>
            <p className="mt-2 text-xs text-[#B8B0A3]">Structured Learning Tracks</p>
          </div>
          <div>
            <p className="font-display text-4xl lg:text-5xl font-medium text-[#C7A875]">{summary.courses}</p>
            <p className="mt-2 text-xs text-[#B8B0A3]">Core Curriculum Courses</p>
          </div>
          <div>
            <p className="font-display text-4xl lg:text-5xl font-medium text-[#C7A875]">{summary.lessons}</p>
            <p className="mt-2 text-xs text-[#B8B0A3]">Guided Technical Lessons</p>
          </div>
          <div>
            <p className="font-display text-4xl lg:text-5xl font-medium text-[#C7A875]">{summary.labs + summary.challenges}</p>
            <p className="mt-2 text-xs text-[#B8B0A3]">Authorized Labs & Challenges</p>
          </div>
        </div>

        <div className="pt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-3">
                Professional Trajectories
              </p>
              <h2 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] font-medium text-[#F2EBDD]">
                Prepared for high-trust security roles
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('careers')}
              className="text-xs font-semibold tracking-wider text-[#C7A875] hover:text-[#F2EBDD] transition-colors inline-flex items-center gap-2 shrink-0 cursor-pointer"
            >
              Explore Career Pathways
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
            {CAREER_PATHWAYS.slice(0, 3).map((career) => (
              <div key={career.id} className="pt-6 border-t border-[#F2EBDD]/12">
                <p className="text-xs text-[#C7A875] capitalize mb-2">{career.tier} Entry</p>
                <h3 className="font-display text-2xl font-medium text-[#F2EBDD] mb-2">{career.title}</h3>
                <p className="text-sm text-[#B8B0A3] leading-relaxed">{career.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FINAL CINEMATIC CTA */}
      <section className="border-t border-[#F2EBDD]/10 bg-[#141312]">
        <div className="mx-auto max-w-[960px] px-6 lg:px-10 py-24 lg:py-32 text-center">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-5">
            Begin Your Study
          </p>
          <h2 className="font-display text-[clamp(2.25rem,4.5vw,3.85rem)] font-medium leading-[1.06] text-[#F2EBDD]">
            Security is built by practitioners who understand the system from within.
          </h2>
          <p className="mt-6 text-[15px] text-[#B8B0A3] max-w-xl mx-auto leading-relaxed">
            Sign in to enroll in structured tracks, synchronize progress across devices, sit timed examinations, and build a verifiable record of mastery.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="btn-champagne px-8 py-3.5 text-xs font-semibold tracking-wider cursor-pointer"
            >
              Enter OBSIDIAN
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-8 py-3.5 text-xs font-semibold tracking-wider text-[#F2EBDD] border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
            >
              Contact the Institution
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
