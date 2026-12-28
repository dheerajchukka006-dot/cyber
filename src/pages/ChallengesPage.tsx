import { useState } from 'react';
import { Check } from 'lucide-react';
import { CHALLENGES } from '../../shared/curriculum.ts';
import type { RouteKey } from '../../shared/types.ts';
import type { ChallengeSubmissionRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface ChallengesPageProps {
  onNavigate: (route: RouteKey) => void;
  submissions: ChallengeSubmissionRecord[];
  onChallengeSolved: (challengeId: string, pointsAwarded: number) => Promise<void>;
}

export function ChallengesPage({ onNavigate, submissions, onChallengeSolved }: ChallengesPageProps) {
  const { user, getIdToken } = useAuth();
  const [selectedId, setSelectedId] = useState(CHALLENGES[0].id);
  const [answer, setAnswer] = useState('');
  const [hintVisible, setHintVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ solved: boolean; message: string } | null>(null);

  const challenge = CHALLENGES.find((c) => c.id === selectedId) || CHALLENGES[0];
  const solvedIds = new Set(submissions.filter((s) => s.solved).map((s) => s.challengeId));
  const isSolved = solvedIds.has(challenge.id);
  const totalPoints = submissions.filter((s) => s.solved).reduce((sum, s) => sum + s.pointsAwarded, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('auth');
      return;
    }
    if (!answer.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/challenges/${encodeURIComponent(challenge.id)}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || ''}`,
        },
        body: JSON.stringify({ answer: answer.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ solved: false, message: data.error || 'Verification failed.' });
        return;
      }
      setFeedback({ solved: Boolean(data.solved), message: data.explanation });
      if (data.solved) {
        await onChallengeSolved(challenge.id, Number(data.pointsAwarded || challenge.points));
        setAnswer('');
      }
    } catch {
      setFeedback({ solved: false, message: 'Unable to reach verification server. Please retry.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Analytical Challenges</p>
            <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
              Server-verified problem solving.
            </h1>
            <p className="mt-4 text-[15px] text-[#B8B0A3]">
              Answers are verified exclusively on the backend against isolated defensive fixtures.
            </p>
          </div>
          {user ? (
            <div className="surface-panel px-6 py-4 tabular-nums">
              <p className="text-xs text-[#B8B0A3]">Accumulated Points</p>
              <p className="font-display text-3xl text-[#C7A875]">{totalPoints}</p>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-4 space-y-2">
            {CHALLENGES.map((item) => {
              const solved = solvedIds.has(item.id);
              const active = item.id === challenge.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setAnswer('');
                    setFeedback(null);
                    setHintVisible(false);
                  }}
                  className={`w-full text-left p-5 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#191817] border-[#C7A875]/55'
                      : 'bg-[#141312] border-[#F2EBDD]/10 hover:border-[#F2EBDD]/25'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-[#B8B0A3] mb-1.5 tabular-nums">
                    <span className="capitalize text-[#C7A875]">{item.difficulty} · {item.points} pts</span>
                    {solved ? (
                      <span className="inline-flex items-center gap-1 text-[#C7A875]">
                        <Check className="h-3.5 w-3.5" />
                        Solved
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm font-medium text-[#F2EBDD]">{item.title}</p>
                  <p className="text-xs text-[#B8B0A3] mt-1">{item.domain}</p>
                </button>
              );
            })}
          </aside>

          <section className="lg:col-span-8 surface-panel p-8">
            <div className="pb-6 border-b border-[#F2EBDD]/10">
              <div className="flex items-center justify-between gap-4 text-xs text-[#B8B0A3] mb-3 tabular-nums">
                <span className="capitalize text-[#C7A875]">{challenge.domain} · {challenge.difficulty}</span>
                <span>{challenge.points} points</span>
              </div>
              <h2 className="font-display text-3xl font-medium text-[#F2EBDD]">{challenge.title}</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#B8B0A3]">{challenge.prompt}</p>
            </div>

            <div className="my-6 border border-[#F2EBDD]/10 bg-[#101010]">
              <div className="px-4 py-2.5 border-b border-[#F2EBDD]/8 text-xs text-[#B8B0A3]">
                {challenge.artifactLabel}
              </div>
              <pre className="p-5 overflow-x-auto text-xs font-mono text-[#F2EBDD] leading-relaxed">
                <code>{challenge.artifactContent}</code>
              </pre>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label htmlFor="challenge-answer" className="block text-xs text-[#B8B0A3] mb-2">
                  Your Answer ({challenge.answerFormat})
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="challenge-answer"
                    type="text"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    disabled={submitting}
                    placeholder={user ? 'Enter solution for server verification' : 'Sign in to submit answers'}
                    className="flex-1 bg-[#101010] border border-[#F2EBDD]/15 px-4 py-3 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-champagne px-6 py-3 text-xs font-semibold tracking-wider whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Verifying...' : user ? 'Verify Answer' : 'Sign In'}
                  </button>
                </div>
              </div>
            </form>

            {feedback ? (
              <div
                className={`mt-5 p-4 border text-sm ${
                  feedback.solved
                    ? 'border-[#C7A875]/60 bg-[#C7A875]/10 text-[#F2EBDD]'
                    : 'border-[#F2EBDD]/20 bg-[#101010] text-[#B8B0A3]'
                }`}
              >
                <p className="font-semibold text-xs mb-1 text-[#C7A875]">
                  {feedback.solved ? 'Verified Correct' : 'Incorrect Response'}
                </p>
                <p>{feedback.message}</p>
              </div>
            ) : null}

            {isSolved && !feedback ? (
              <p className="mt-5 text-xs text-[#C7A875]">
                This challenge is verified and recorded on your profile.
              </p>
            ) : null}

            <div className="mt-8 pt-6 border-t border-[#F2EBDD]/10">
              <button
                type="button"
                onClick={() => setHintVisible((prev) => !prev)}
                className="text-xs font-medium text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
              >
                {hintVisible ? 'Hide Hint' : 'Reveal Hint'}
              </button>
              {hintVisible ? <p className="mt-3 text-sm text-[#B8B0A3]">{challenge.hint}</p> : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
