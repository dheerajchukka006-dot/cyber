import { useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { LABS } from '../../shared/curriculum.ts';
import type { RouteKey } from '../../shared/types.ts';
import type { LabProgressRecord } from '../hooks/useUserData.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface LabsPageProps {
  onNavigate: (route: RouteKey) => void;
  labProgress: LabProgressRecord[];
  onUpdateLabSteps: (labId: string, completedSteps: string[], totalSteps: number) => Promise<void>;
}

export function LabsPage({ onNavigate, labProgress, onUpdateLabSteps }: LabsPageProps) {
  const { user } = useAuth();
  const [selectedLabId, setSelectedLabId] = useState(LABS[0].id);
  const [showHints, setShowHints] = useState(false);
  const [savingStep, setSavingStep] = useState<string | null>(null);

  const lab = LABS.find((l) => l.id === selectedLabId) || LABS[0];
  const progress = labProgress.find((p) => p.labId === lab.id);
  const checked = new Set(progress?.completedSteps || []);

  const toggleStep = async (stepId: string) => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    setSavingStep(stepId);
    const next = new Set(checked);
    if (next.has(stepId)) next.delete(stepId);
    else next.add(stepId);
    try {
      await onUpdateLabSteps(lab.id, Array.from(next), lab.steps.length);
    } finally {
      setSavingStep(null);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="max-w-3xl mb-12">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Authorized Practice Labs</p>
          <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
            Structured defensive exercises.
          </h1>
          <p className="mt-4 text-[15px] text-[#B8B0A3]">
            Step-by-step guided lab specifications executed strictly inside your own isolated workstation or virtual machine. These guides do not simulate a live remote terminal.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-4 space-y-2">
            {LABS.map((item) => {
              const itemProg = labProgress.find((p) => p.labId === item.id);
              const doneCount = itemProg?.completedSteps.length || 0;
              const active = item.id === lab.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedLabId(item.id);
                    setShowHints(false);
                  }}
                  className={`w-full text-left p-5 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#191817] border-[#C7A875]/55'
                      : 'bg-[#141312] border-[#F2EBDD]/10 hover:border-[#F2EBDD]/25'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-[#B8B0A3] mb-1.5 tabular-nums">
                    <span className="capitalize text-[#C7A875]">{item.difficulty}</span>
                    <span>
                      {doneCount}/{item.steps.length} steps
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#F2EBDD]">{item.title}</p>
                  <p className="text-xs text-[#B8B0A3] mt-1">
                    {item.domain} · {item.estimatedMinutes} min
                  </p>
                </button>
              );
            })}
          </aside>

          <section className="lg:col-span-8 surface-panel p-8">
            <div className="pb-6 border-b border-[#F2EBDD]/10">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-[#B8B0A3] tabular-nums">
                <span className="text-[#C7A875] capitalize">
                  {lab.domain} · {lab.difficulty} · {lab.estimatedMinutes} min
                </span>
                <span>{progress?.status === 'completed' ? 'Completed' : `${checked.size}/${lab.steps.length} verified`}</span>
              </div>
              <h2 className="font-display text-3xl font-medium text-[#F2EBDD]">{lab.title}</h2>
              <p className="mt-3 text-xs text-[#80664A]">{lab.environmentNotice}</p>
            </div>

            <div className="py-6 border-b border-[#F2EBDD]/10">
              <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD] mb-3">Lab Objectives</h3>
              <ul className="space-y-2 text-sm text-[#B8B0A3]">
                {lab.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>

            <div className="py-6 space-y-5">
              <h3 className="text-xs font-semibold tracking-wider text-[#F2EBDD]">Execution Steps</h3>
              {lab.steps.map((step, idx) => {
                const isDone = checked.has(step.id);
                return (
                  <div key={step.id} className="border border-[#F2EBDD]/10 bg-[#101010] p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-[#F2EBDD]">
                          {idx + 1}. {step.title}
                        </p>
                        <p className="mt-2 text-sm text-[#B8B0A3] leading-relaxed">{step.instruction}</p>
                      </div>
                      <button
                        type="button"
                        disabled={savingStep === step.id}
                        onClick={() => void toggleStep(step.id)}
                        className={`shrink-0 h-8 px-3 text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                          isDone
                            ? 'border-[#C7A875] text-[#C7A875] bg-[#191817]'
                            : 'border-[#F2EBDD]/20 text-[#B8B0A3] hover:text-[#F2EBDD] hover:border-[#C7A875]'
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : null}
                        {isDone ? 'Done' : 'Mark Done'}
                      </button>
                    </div>
                    {step.commandReference ? (
                      <pre className="mt-4 p-3.5 bg-[#191817] border border-[#F2EBDD]/8 text-xs font-mono text-[#F2EBDD]/90 overflow-x-auto">
                        <code>{step.commandReference}</code>
                      </pre>
                    ) : null}
                    <p className="mt-3 text-xs text-[#80664A]">Verification: {step.verificationNote}</p>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#F2EBDD]/10">
              <button
                type="button"
                onClick={() => setShowHints((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
              >
                {showHints ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {showHints ? 'Hide Instructor Hints' : 'Reveal Instructor Hints'}
              </button>
              {showHints ? (
                <ul className="mt-4 space-y-2 text-sm text-[#B8B0A3]">
                  {lab.hints.map((hint) => (
                    <li key={hint}>{hint}</li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-6 pt-5 border-t border-[#F2EBDD]/8">
                <p className="text-xs font-semibold text-[#F2EBDD] mb-1">Reflection Check</p>
                <p className="text-sm text-[#B8B0A3]">{lab.assessmentQuestion}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
