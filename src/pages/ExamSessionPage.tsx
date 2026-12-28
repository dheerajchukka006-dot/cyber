import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock, Flag } from 'lucide-react';
import type {
  ExamDefinition,
  ExamGradingResult,
  PublicExamQuestion,
  RouteKey,
} from '../../shared/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface ExamSessionPageProps {
  examId: string;
  onNavigate: (route: RouteKey) => void;
  onExamCompleted: (result: ExamGradingResult) => Promise<void>;
}

export function ExamSessionPage({ examId, onNavigate, onExamCompleted }: ExamSessionPageProps) {
  const { user, getIdToken } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exam, setExam] = useState<ExamDefinition | null>(null);
  const [sessionToken, setSessionToken] = useState<string>('');
  const [questions, setQuestions] = useState<PublicExamQuestion[]>([]);
  const [expiresAt, setExpiresAt] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ExamGradingResult | null>(null);

  const submittedRef = useRef(false);

  const submitExam = useCallback(async () => {
    if (submittedRef.current || !sessionToken || !exam) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/exams/${encodeURIComponent(exam.id)}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || ''}`,
        },
        body: JSON.stringify({ sessionToken, answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        submittedRef.current = false;
        setError(data.error || 'Could not submit examination.');
        return;
      }
      const graded = data as ExamGradingResult;
      setResult(graded);
      await onExamCompleted(graded);
    } catch {
      submittedRef.current = false;
      setError('Submission failed due to a network issue. Please retry.');
    } finally {
      setSubmitting(false);
    }
  }, [sessionToken, exam, answers, getIdToken, onExamCompleted]);

  useEffect(() => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getIdToken();
        const res = await fetch(`/api/exams/${encodeURIComponent(examId)}/start`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token || ''}`,
          },
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || 'Failed to start examination.');
          return;
        }
        setExam(data.exam);
        setSessionToken(data.sessionToken);
        setQuestions(data.questions);
        setExpiresAt(data.expiresAt);
        setRemainingSeconds(Math.max(0, Math.floor((data.expiresAt - Date.now()) / 1000)));
      } catch {
        if (active) setError('Unable to reach the examination server.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [examId, user, getIdToken, onNavigate]);

  // Countdown timer with automatic submission on timeout
  useEffect(() => {
    if (!expiresAt || result) return;
    const timer = window.setInterval(() => {
      const secs = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs === 0 && !submittedRef.current) {
        window.clearInterval(timer);
        void submitExam();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, result, submitExam]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const selectOption = (question: PublicExamQuestion, optionId: string) => {
    setAnswers((prev) => {
      const existing = prev[question.id] || [];
      if (question.type === 'multiple') {
        const next = existing.includes(optionId)
          ? existing.filter((id) => id !== optionId)
          : [...existing, optionId];
        return { ...prev, [question.id]: next };
      }
      return { ...prev, [question.id]: [optionId] };
    });
  };

  const toggleFlag = (qId: string) => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="pt-32 pb-24 text-center px-6 text-[#B8B0A3]">
        <p className="font-display text-2xl text-[#F2EBDD]">Preparing examination session...</p>
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="pt-32 pb-24 max-w-lg mx-auto px-6 text-center">
        <p className="font-display text-2xl text-[#F2EBDD] mb-3">Session unavailable</p>
        <p className="text-sm text-[#B8B0A3] mb-6">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('exams')}
          className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer"
        >
          Return to Exam Centre
        </button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
        <div className="mx-auto max-w-[1040px] px-6 lg:px-10">
          <div className="surface-panel p-8 lg:p-10 mb-8">
            <p className="text-xs font-medium tracking-[0.2em] text-[#C7A875] mb-3">
              Examination Report
            </p>
            <h1 className="font-display text-4xl font-medium text-[#F2EBDD]">{result.examTitle}</h1>
            <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-[#F2EBDD]/10 tabular-nums">
              <div>
                <p className="text-xs text-[#B8B0A3]">Marks Earned</p>
                <p className="font-display text-3xl text-[#F2EBDD]">
                  {result.score} / {result.totalMarks}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#B8B0A3]">Percentage</p>
                <p className="font-display text-3xl text-[#C7A875]">{result.percentage}%</p>
              </div>
              <div>
                <p className="text-xs text-[#B8B0A3]">Outcome</p>
                <p className="font-display text-2xl text-[#F2EBDD]">
                  {result.passed ? 'Passed' : 'Not Passed'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#B8B0A3]">Duration</p>
                <p className="font-display text-2xl text-[#F2EBDD]">{formatTimer(result.durationSeconds)}</p>
              </div>
            </div>

            {result.certificateCode ? (
              <div className="mt-6 p-5 border border-[#C7A875]/45 bg-[#191817] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#C7A875] font-semibold">Certificate Issued</p>
                  <p className="font-mono text-sm text-[#F2EBDD] mt-1">{result.certificateCode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('certifications')}
                  className="btn-champagne px-5 py-2.5 text-xs font-semibold cursor-pointer"
                >
                  Open Certificates Vault
                </button>
              </div>
            ) : null}

            <div className="mt-8">
              <h2 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Topic Performance</h2>
              <div className="space-y-3">
                {result.topicBreakdown.map((t) => (
                  <div key={t.topic}>
                    <div className="flex justify-between text-xs mb-1 tabular-nums">
                      <span className="text-[#F2EBDD]">{t.topic}</span>
                      <span className="text-[#B8B0A3]">
                        {t.correct}/{t.total} ({t.percentage}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#292725]">
                      <div className="h-full bg-[#C7A875]" style={{ width: `${t.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#F2EBDD]/10">
              <h2 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-3">Recommendations</h2>
              <ul className="space-y-2 text-sm text-[#B8B0A3]">
                {result.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>

          <h2 className="font-display text-2xl font-medium mb-4">Detailed Question Review</h2>
          <div className="space-y-4">
            {result.questions.map((q, idx) => (
              <div key={q.questionId} className="surface-panel p-6">
                <div className="flex items-center justify-between text-xs mb-2 tabular-nums">
                  <span className="text-[#C7A875]">
                    Question {idx + 1} · {q.topic}
                  </span>
                  <span className={q.isCorrect ? 'text-[#C7A875]' : 'text-[#B8B0A3]'}>
                    {q.isCorrect ? `Correct (+${q.marksEarned})` : `Incorrect (${q.marksEarned})`}
                  </span>
                </div>
                <p className="text-sm text-[#F2EBDD] mb-3">{q.prompt}</p>
                <p className="text-xs text-[#B8B0A3] leading-relaxed">{q.explanation}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex gap-4">
            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="btn-champagne px-6 py-3 text-xs font-semibold cursor-pointer"
            >
              Return to Examination Centre
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-6 py-3 text-xs font-semibold border border-[#F2EBDD]/20 hover:border-[#C7A875] cursor-pointer"
            >
              Open Student Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => (answers[q.id] || []).length > 0).length;

  return (
    <div className="pt-24 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#F2EBDD]/10 mb-8">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="inline-flex items-center gap-1.5 text-xs text-[#B8B0A3] hover:text-[#C7A875] mb-1 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit without submitting
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-medium">{exam?.title}</h1>
          </div>
          <div className="flex items-center gap-3 px-4 py-2.5 border border-[#C7A875]/45 bg-[#191817] font-mono text-sm tabular-nums text-[#C7A875]">
            <Clock className="h-4 w-4" />
            <span>{formatTimer(remainingSeconds)}</span>
          </div>
        </div>

        {error ? (
          <div className="mb-6 p-4 border border-[#C7A875]/40 bg-[#191817] text-xs text-[#F2EBDD]">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 surface-panel p-8">
            <div className="flex items-center justify-between text-xs text-[#B8B0A3] mb-5 tabular-nums">
              <span className="text-[#C7A875]">
                Question {currentIndex + 1} of {questions.length} · {activeQuestion.topic}
              </span>
              <span>
                {activeQuestion.marks} marks · {activeQuestion.type === 'multiple' ? 'Select all that apply' : 'Single selection'}
              </span>
            </div>

            <h2 className="text-lg leading-relaxed text-[#F2EBDD] mb-8">{activeQuestion.prompt}</h2>

            <div className="space-y-3">
              {activeQuestion.options.map((opt) => {
                const selected = (answers[activeQuestion.id] || []).includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectOption(activeQuestion, opt.id)}
                    className={`w-full text-left p-4 border transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                      selected
                        ? 'border-[#C7A875] bg-[#C7A875]/10 text-[#F2EBDD]'
                        : 'border-[#F2EBDD]/12 bg-[#101010] text-[#B8B0A3] hover:border-[#F2EBDD]/30 hover:text-[#F2EBDD]'
                    }`}
                  >
                    <span className="text-sm">{opt.text}</span>
                    {selected ? <Check className="h-4 w-4 text-[#C7A875] shrink-0" /> : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-10 pt-6 border-t border-[#F2EBDD]/10 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => toggleFlag(activeQuestion.id)}
                className={`inline-flex items-center gap-2 text-xs px-4 py-2 border transition-colors cursor-pointer ${
                  flagged.has(activeQuestion.id)
                    ? 'border-[#C7A875] text-[#C7A875]'
                    : 'border-[#F2EBDD]/20 text-[#B8B0A3] hover:text-[#F2EBDD]'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {flagged.has(activeQuestion.id) ? 'Flagged for Review' : 'Mark for Review'}
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 text-xs border border-[#F2EBDD]/20 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                    className="btn-champagne px-5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitExam()}
                    className="btn-champagne px-6 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Submit Examination'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="surface-panel p-6">
              <p className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-4">Question Palette</p>
              <div className="grid grid-cols-5 gap-2 mb-5">
                {questions.map((q, idx) => {
                  const isAnswered = (answers[q.id] || []).length > 0;
                  const isFlagged = flagged.has(q.id);
                  const isActive = idx === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-10 font-mono text-xs border transition-colors tabular-nums cursor-pointer ${
                        isActive
                          ? 'border-[#C7A875] bg-[#C7A875] text-[#101010] font-semibold'
                          : isFlagged
                            ? 'border-[#C7A875] text-[#C7A875] bg-[#191817]'
                            : isAnswered
                              ? 'border-[#F2EBDD]/35 text-[#F2EBDD] bg-[#292725]'
                              : 'border-[#F2EBDD]/12 text-[#B8B0A3] bg-[#101010]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="text-xs text-[#B8B0A3] space-y-1.5 tabular-nums border-t border-[#F2EBDD]/10 pt-4">
                <p>Answered: {answeredCount} / {questions.length}</p>
                <p>Unanswered: {questions.length - answeredCount}</p>
                <p>Marked for Review: {flagged.size}</p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitExam()}
                className="mt-6 w-full btn-champagne py-3 text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Grading on Server...' : 'Finish & Submit'}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
