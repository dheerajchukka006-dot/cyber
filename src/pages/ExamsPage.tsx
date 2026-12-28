import { ArrowRight } from 'lucide-react';
import { EXAMS } from '../../shared/curriculum.ts';
import type { RouteKey } from '../../shared/types.ts';
import type { ExamAttemptRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { ArchitecturalImage } from '../components/ArchitecturalImage.tsx';

interface ExamsPageProps {
  onNavigate: (route: RouteKey, param?: string) => void;
  examAttempts: ExamAttemptRecord[];
}

export function ExamsPage({ onNavigate, examAttempts }: ExamsPageProps) {
  const { user } = useAuth();

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-14 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Examination Centre</p>
            <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
              Timed assessments scored on the server.
            </h1>
            <p className="mt-5 text-[15px] leading-relaxed text-[#B8B0A3] max-w-xl">
              Answer keys never enter the browser prior to submission. Each session issues a signed timer token, tracks question navigation and review flags, enforces negative marking where noted, and produces a verifiable certificate upon passing.
            </p>
          </div>
          <div className="lg:col-span-5">
            <ArchitecturalImage
              slot="exam"
              alt="OBSIDIAN examination chamber"
              className="w-full h-[260px] lg:h-full min-h-[260px] border border-[#F2EBDD]/10"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {EXAMS.map((exam) => {
            const attempts = examAttempts.filter((a) => a.examId === exam.id);
            const best = attempts.reduce<ExamAttemptRecord | null>(
              (acc, cur) => (!acc || cur.percentage > acc.percentage ? cur : acc),
              null,
            );
            return (
              <article key={exam.id} className="surface-panel p-8 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8B0A3] mb-3 tabular-nums">
                    <span className="capitalize text-[#C7A875]">{exam.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exam.durationMinutes} Minutes</span>
                    <span aria-hidden="true">·</span>
                    <span>{exam.totalMarks} Marks</span>
                    <span aria-hidden="true">·</span>
                    <span>Pass {exam.passPercentage}%</span>
                  </div>
                  <h2 className="font-display text-2xl lg:text-3xl font-medium text-[#F2EBDD] mb-3">
                    {exam.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#B8B0A3] mb-5">{exam.description}</p>
                  <p className="text-xs text-[#80664A] tabular-nums">
                    Topics: {exam.topics.join(' · ')}
                    {exam.negativeMarking > 0 ? ` · -${exam.negativeMarking} mark per incorrect answer` : ' · No negative marking'}
                  </p>
                </div>

                <div className="mt-8 pt-5 border-t border-[#F2EBDD]/10 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[#B8B0A3] tabular-nums">
                    {best
                      ? `Best Score: ${best.percentage}% (${best.passed ? 'Passed' : 'Not Passed'})`
                      : `${exam.questionCount} questions`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(user ? 'exam-session' : 'auth', exam.id)}
                    className="btn-champagne inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-wider cursor-pointer"
                  >
                    {user ? 'Begin Examination' : 'Sign In to Sit Exam'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {user && examAttempts.length > 0 ? (
          <section className="mt-16">
            <h2 className="font-display text-3xl font-medium mb-6">Your Examination History</h2>
            <div className="overflow-x-auto surface-panel">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#F2EBDD]/10 text-xs text-[#B8B0A3]">
                  <tr>
                    <th className="py-3.5 px-5 font-medium">Examination</th>
                    <th className="py-3.5 px-5 font-medium text-right">Marks</th>
                    <th className="py-3.5 px-5 font-medium text-right">Percentage</th>
                    <th className="py-3.5 px-5 font-medium">Outcome</th>
                    <th className="py-3.5 px-5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EBDD]/8 tabular-nums">
                  {examAttempts.map((attempt) => (
                    <tr key={attempt.id} className="hover:bg-[#201E1C]/60">
                      <td className="py-3.5 px-5 text-[#F2EBDD]">{attempt.examTitle}</td>
                      <td className="py-3.5 px-5 text-right text-[#B8B0A3]">
                        {attempt.score}/{attempt.totalMarks}
                      </td>
                      <td className="py-3.5 px-5 text-right text-[#C7A875]">{attempt.percentage}%</td>
                      <td className="py-3.5 px-5 text-[#F2EBDD]">{attempt.passed ? 'Passed' : 'Review Required'}</td>
                      <td className="py-3.5 px-5 text-xs text-[#B8B0A3]">
                        {attempt.submittedAtIso ? new Date(attempt.submittedAtIso).toLocaleDateString() : 'Recorded'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
