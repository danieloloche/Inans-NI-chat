import { useState } from 'react';
import { 
  Award, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Check, 
  ShieldCheck, 
  Sparkles, 
  Target, 
  ThumbsUp, 
  ThumbsDown,
  ListTodo
} from 'lucide-react';
import { InansDecisionData } from '../types';

interface DecisionCardProps {
  decision: InansDecisionData;
}

export function DecisionCard({ decision }: DecisionCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  const toggleStep = (index: number) => {
    setCompletedSteps(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const handleCopyPlan = async () => {
    try {
      const stepsText = decision.actionSteps?.map((step, idx) => `${idx + 1}. ${step}`).join('\n') || '';
      const textToCopy = `🎯 INANS DECISION: ${decision.decision}\nConfidence: ${decision.confidence}\n\nRationale:\n${decision.rationale}\n\nAction Steps:\n${stepsText}${decision.riskMitigation ? `\n\nRisk Mitigation:\n${decision.riskMitigation}` : ''}`;
      
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('Failed to copy decision plan', e);
    }
  };

  const totalSteps = decision.actionSteps?.length || 0;
  const completedCount = Object.values(completedSteps).filter(Boolean).length;
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  return (
    <div className="my-3 overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50/95 via-orange-50/70 to-amber-100/40 dark:border-amber-700/60 dark:from-stone-900/95 dark:via-stone-900/80 dark:to-amber-950/30 p-3.5 sm:p-4 text-xs shadow-md transition-all">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 dark:border-stone-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-xs">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-stone-900 dark:text-stone-100">
                Inans Autonomous Decision
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/50">
                <Sparkles className="h-2.5 w-2.5 text-amber-500" />
                Decided & Verified
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Evaluated options, weighed trade-offs & committed to action
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {decision.confidence && (
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800/60">
              {decision.confidence}
            </span>
          )}

          <button
            type="button"
            onClick={handleCopyPlan}
            className="flex items-center gap-1 rounded-lg bg-white/80 dark:bg-stone-800 px-2 py-1 text-[11px] font-medium text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-white dark:hover:bg-stone-700 transition-colors cursor-pointer shadow-2xs"
            title="Copy Decision & Action Plan"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy Plan'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="rounded-lg p-1 text-stone-500 hover:bg-amber-100/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            aria-label={isExpanded ? 'Collapse decision' : 'Expand decision'}
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Chosen Decision Announcement */}
      <div className="mt-3 rounded-xl bg-white/90 dark:bg-stone-900/90 border border-amber-200/90 dark:border-stone-800 p-3 sm:p-3.5 shadow-xs">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500 text-white shrink-0 shadow-2xs">
            <CheckCircle2 className="h-3.5 w-3.5" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Recommended Choice & Action
            </span>
            <h4 className="text-sm font-bold text-stone-950 dark:text-white mt-0.5 leading-snug">
              {decision.decision}
            </h4>
            <p className="mt-1 text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-sans">
              {decision.rationale}
            </p>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-3.5 space-y-3 pt-1">
          {/* Options Comparison if available */}
          {decision.optionsEvaluated && decision.optionsEvaluated.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-stone-800 dark:text-stone-200 font-bold text-[11px] uppercase tracking-wider">
                <Target className="h-3.5 w-3.5 text-orange-500" />
                <span>Options Evaluated & Trade-off Scoring</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {decision.optionsEvaluated.map((opt, idx) => {
                  const isSelected = opt.verdict === 'selected';
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border p-2.5 transition-all ${
                        isSelected
                          ? 'border-emerald-300 bg-emerald-50/90 dark:border-emerald-800 dark:bg-emerald-950/30 ring-1 ring-emerald-400/40'
                          : 'border-stone-200 bg-white/80 dark:border-stone-800 dark:bg-stone-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1.5">
                        <span className="font-bold text-xs text-stone-900 dark:text-stone-100 truncate">
                          {opt.name}
                        </span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            isSelected
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                          }`}
                        >
                          {isSelected ? '✓ Selected' : opt.verdict === 'runner_up' ? 'Runner-up' : 'Alternative'}
                        </span>
                      </div>

                      {opt.pros && opt.pros.length > 0 && (
                        <div className="space-y-1 mb-1.5">
                          {opt.pros.map((pro, pIdx) => (
                            <div key={pIdx} className="flex items-start gap-1 text-[11px] text-emerald-800 dark:text-emerald-300">
                              <ThumbsUp className="h-2.5 w-2.5 mt-0.5 shrink-0 text-emerald-600" />
                              <span className="leading-tight">{pro}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {opt.cons && opt.cons.length > 0 && (
                        <div className="space-y-1">
                          {opt.cons.map((con, cIdx) => (
                            <div key={cIdx} className="flex items-start gap-1 text-[11px] text-stone-600 dark:text-stone-400">
                              <ThumbsDown className="h-2.5 w-2.5 mt-0.5 shrink-0 text-stone-400" />
                              <span className="leading-tight">{con}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Interactive Action Steps Checklist */}
          {decision.actionSteps && decision.actionSteps.length > 0 && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white/80 dark:bg-stone-900/70 p-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 font-bold text-[11px] text-stone-800 dark:text-stone-200 uppercase tracking-wider">
                  <ListTodo className="h-3.5 w-3.5 text-amber-500" />
                  <span>Immediate Action Steps</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-stone-500">
                  <span>{completedCount}/{totalSteps} complete ({progressPercent}%)</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden mb-2.5">
                <div 
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="space-y-1.5">
                {decision.actionSteps.map((step, idx) => {
                  const isDone = Boolean(completedSteps[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleStep(idx)}
                      className={`flex w-full items-start gap-2.5 p-2 rounded-lg text-left transition-colors cursor-pointer ${
                        isDone 
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/20 text-stone-400 dark:text-stone-500 line-through' 
                          : 'hover:bg-amber-50/50 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      <div className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        isDone
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800'
                      }`}>
                        {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                      <span className="text-xs leading-relaxed">
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Risk Mitigation / Contingency Plan */}
          {decision.riskMitigation && (
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/60 dark:border-teal-900/50 dark:bg-teal-950/20 p-2.5 flex items-start gap-2 text-teal-900 dark:text-teal-200">
              <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <span className="font-bold text-[10px] uppercase tracking-wider block text-teal-800 dark:text-teal-300">
                  Risk Mitigation & Safeguards
                </span>
                <p className="text-[11px] text-teal-900/90 dark:text-teal-200/90 mt-0.5 leading-relaxed font-sans">
                  {decision.riskMitigation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
