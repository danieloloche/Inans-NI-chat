import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  Loader2,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import type { TaskStep } from '../types';

interface TaskStepsChecklistProps {
  steps: TaskStep[];
  isStreaming?: boolean;
}

export function TaskStepsChecklist({ steps, isStreaming = false }: TaskStepsChecklistProps) {
  const [userToggled, setUserToggled] = useState(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(isStreaming);

  const total = steps.length;
  const doneCount = steps.filter((s) => s.status === 'done').length;
  const allTerminal =
    total > 0 &&
    steps.every((s) => s.status === 'done' || s.status === 'skipped' || s.status === 'failed');

  useEffect(() => {
    if (userToggled) return;
    if (isStreaming) {
      setIsExpanded(true);
    } else if (allTerminal) {
      setIsExpanded(false);
    }
  }, [isStreaming, allTerminal, userToggled]);

  if (!steps || total === 0) return null;

  const activeStep = steps.find((s) => s.status === 'in_progress');
  const hasFailed = steps.some((s) => s.status === 'failed');

  const summaryLabel = isStreaming
    ? activeStep
      ? `${activeStep.title} · ${doneCount}/${total}`
      : `Progress · ${doneCount}/${total}`
    : hasFailed
      ? `${doneCount} of ${total} steps completed`
      : `Completed ${total} ${total === 1 ? 'step' : 'steps'}`;

  const handleToggle = () => {
    setUserToggled(true);
    setIsExpanded((prev) => !prev);
  };

  return (
    <div className="mb-2.5 font-sans">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isExpanded}
        className="inline-flex items-center gap-1.5 py-0.5 text-left text-[12px] font-medium text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 transition-colors cursor-pointer select-none max-w-full"
      >
        {isStreaming ? (
          <Loader2 className="h-3.5 w-3.5 text-orange-500 animate-spin shrink-0" />
        ) : hasFailed ? (
          <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        )}
        <span className="truncate tabular-nums">{summaryLabel}</span>
        <ChevronRight
          className={`h-3.5 w-3.5 text-stone-400 transition-transform duration-200 shrink-0 ${
            isExpanded ? 'rotate-90' : ''
          }`}
        />
      </button>

      {isExpanded && (
        <ul className="mt-1.5 ml-1.5 pl-3 border-l-2 border-orange-200/80 dark:border-orange-900/50 space-y-1.5">
          {steps.map((step, idx) => (
            <li key={`${idx}-${step.title}`} className="flex items-start gap-2 text-[12px] leading-snug">
              {step.status === 'done' && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              {step.status === 'in_progress' && (
                <Loader2 className="h-3.5 w-3.5 text-orange-500 animate-spin shrink-0 mt-0.5" />
              )}
              {step.status === 'failed' && (
                <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
              )}
              {step.status === 'skipped' && (
                <MinusCircle className="h-3.5 w-3.5 text-stone-400 shrink-0 mt-0.5" />
              )}
              {step.status === 'pending' && (
                <Circle className="h-3.5 w-3.5 text-stone-300 dark:text-stone-600 shrink-0 mt-0.5" />
              )}
              <span
                className={
                  step.status === 'in_progress'
                    ? 'text-stone-800 dark:text-stone-100 font-medium'
                    : step.status === 'done' || step.status === 'skipped'
                      ? 'text-stone-500 dark:text-stone-400'
                      : step.status === 'failed'
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-stone-600 dark:text-stone-400'
                }
              >
                {step.title}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
