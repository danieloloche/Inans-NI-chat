import React, { useState } from 'react';
import { 
  Globe, 
  ExternalLink, 
  Sparkles, 
  Terminal, 
  Code2, 
  CheckCircle2, 
  AlertCircle, 
  ChevronDown, 
  ChevronUp, 
  Share2, 
  Table as TableIcon, 
  Copy,
  Check,
  Scale,
  ListTodo,
  CheckSquare,
  BookOpen,
  Phone,
  MessageCircle,
  Mail,
  MapPin,
  Calendar,
  Bell,
  Play,
  Music,
  Send,
  Smartphone,
  UserPlus,
  Download,
  Wand2,
  Eye,
  Maximize2,
  Minimize2,
  RotateCcw,
  Lightbulb,
  Volume2,
  FileSearch,
  FileText,
  UserCheck,
  Users,
  Zap,
  Plug,
  Monitor,
  ShieldAlert,
  History
} from 'lucide-react';
import {
  ToolInvocation,
  WorkspacePendingConfirmation
} from '../types';
import { ALL_RECALL_SOURCE_NAMES, formatShortRecallDate } from '../utils/conversationRecall';
import { DecisionCard } from './DecisionCard';
import { GoogleSignInButton } from './GoogleSignInButton';
import { connectGoogleWorkspace } from '../firebase';
import {
  buildPhoneLaunchUrl,
  downloadCalendarIcs,
  shareViaPhoneSheet,
  isContactPickerSupported,
  pickPhoneContact
} from '../utils/phoneActions';

interface ToolInvocationCardProps {
  tool: ToolInvocation;
  onOpenWorkspaceAuth?: () => void;
  onConfirmWorkspaceAction?: (confirmation: WorkspacePendingConfirmation) => void;
}

export function ToolInvocationCard({
  tool,
  onOpenWorkspaceAuth,
  onConfirmWorkspaceAction
}: ToolInvocationCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [wsAuthBusy, setWsAuthBusy] = useState(false);

  const handleWorkspaceSignIn = async () => {
    if (onOpenWorkspaceAuth) {
      onOpenWorkspaceAuth();
      return;
    }
    setWsAuthBusy(true);
    try {
      await connectGoogleWorkspace();
    } catch {}
    setWsAuthBusy(false);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code', err);
    }
  };

  if (tool.tool === 'web_search') {
    const citations = tool.citations || [];
    return (
      <div className="my-2 rounded-xl border border-sky-200/80 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30 p-3 text-xs shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-sky-900 dark:text-sky-200">
            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Globe className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold">Web Search Grounding</span>
            <span className="text-[11px] text-sky-700/80 dark:text-sky-400 truncate max-w-xs sm:max-w-md">
              "{tool.queryOrInput}"
            </span>
          </div>

          {citations.length > 0 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs text-sky-700 hover:bg-sky-200/50 dark:text-sky-300 dark:hover:bg-sky-900/50 transition-colors font-medium cursor-pointer"
              type="button"
            >
              <span>{citations.length} {citations.length === 1 ? 'source' : 'sources'}</span>
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {isExpanded && citations.length > 0 && (
          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-sky-200/60 dark:border-sky-900/50">
            {citations.map((c, idx) => (
              <a
                key={idx}
                href={c.url}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex items-center justify-between gap-2 rounded-lg border border-sky-200/80 bg-white/90 p-2 text-stone-800 hover:border-sky-400 hover:shadow-xs dark:border-sky-800/80 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-sky-500 transition-all"
              >
                <div className="min-w-0">
                  <p className="font-medium text-xs text-stone-900 dark:text-stone-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 line-clamp-1">
                    {c.title}
                  </p>
                  <p className="text-[10px] text-stone-500 dark:text-stone-400 font-mono truncate">
                    {c.domain || new URL(c.url).hostname}
                  </p>
                </div>
                <ExternalLink className="h-3 w-3 text-stone-400 group-hover:text-sky-500 shrink-0" />
              </a>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'social_search') {
    const insights = tool.socialInsights || [];
    return (
      <div className="my-2 rounded-xl border border-violet-200/80 bg-violet-50/70 dark:border-violet-900/60 dark:bg-violet-950/30 p-3 text-xs shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-violet-900 dark:text-violet-200">
            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-violet-500/15 text-violet-600 dark:text-violet-400">
              <Share2 className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold">Social Sentiment & Community Search</span>
            <span className="text-[11px] text-violet-700/80 dark:text-violet-400 truncate max-w-xs sm:max-w-md">
              "{tool.queryOrInput}"
            </span>
          </div>

          {insights.length > 0 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs text-violet-700 hover:bg-violet-200/50 dark:text-violet-300 dark:hover:bg-violet-900/50 transition-colors font-medium cursor-pointer"
              type="button"
            >
              <span>{insights.length} platforms</span>
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {tool.summary && !isExpanded && (
          <p className="mt-1.5 text-[11px] text-violet-800/90 dark:text-violet-300 italic line-clamp-1">
            {tool.summary}
          </p>
        )}

        {isExpanded && insights.length > 0 && (
          <div className="mt-2.5 space-y-2 pt-2 border-t border-violet-200/60 dark:border-violet-900/50">
            {insights.map((item, idx) => {
              const platformLabels: Record<string, { label: string; bg: string; text: string }> = {
                reddit: { label: 'Reddit', bg: 'bg-orange-500/15', text: 'text-orange-600 dark:text-orange-400' },
                x: { label: 'X (Twitter)', bg: 'bg-stone-800/15', text: 'text-stone-800 dark:text-stone-300' },
                youtube: { label: 'YouTube', bg: 'bg-red-500/15', text: 'text-red-600 dark:text-red-400' },
                linkedin: { label: 'LinkedIn', bg: 'bg-blue-600/15', text: 'text-blue-600 dark:text-blue-400' },
                threads: { label: 'Threads', bg: 'bg-zinc-800/15', text: 'text-zinc-800 dark:text-zinc-300' },
                instagram: { label: 'Instagram', bg: 'bg-pink-500/15', text: 'text-pink-600 dark:text-pink-400' },
                other: { label: 'Community', bg: 'bg-violet-500/15', text: 'text-violet-600 dark:text-violet-400' }
              };
              const platInfo = platformLabels[item.platform.toLowerCase()] || platformLabels.other;

              const sentimentBadges: Record<string, { label: string; color: string }> = {
                positive: { label: 'Positive', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
                enthusiastic: { label: 'Enthusiastic 🔥', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' },
                mixed: { label: 'Mixed / Debated', color: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300' },
                critical: { label: 'Critical', color: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' },
                neutral: { label: 'Neutral', color: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300' }
              };
              const sentBadge = sentimentBadges[item.sentiment.toLowerCase()] || sentimentBadges.neutral;

              return (
                <div 
                  key={idx} 
                  className="rounded-lg border border-violet-200/80 bg-white/90 p-2.5 text-stone-800 dark:border-violet-800/80 dark:bg-stone-900 dark:text-stone-200"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md font-semibold text-[10px] ${platInfo.bg} ${platInfo.text}`}>
                        {platInfo.label}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium ${sentBadge.color}`}>
                        {sentBadge.label}
                      </span>
                    </div>
                    {item.estimatedMentions && (
                      <span className="text-[10px] text-stone-400 font-mono">
                        {item.estimatedMentions}
                      </span>
                    )}
                  </div>

                  <p className="font-semibold text-xs text-stone-900 dark:text-stone-100 mb-1">
                    {item.headline}
                  </p>
                  <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed mb-2">
                    {item.summary}
                  </p>

                  {item.sampleQuote && (
                    <blockquote className="border-l-2 border-violet-400 pl-2 text-[10px] italic text-stone-500 dark:text-stone-400 mb-1.5">
                      "{item.sampleQuote}"
                    </blockquote>
                  )}

                  {item.talkingPoints && item.talkingPoints.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.talkingPoints.map((pt, pIdx) => (
                        <span key={pIdx} className="px-1.5 py-0.5 rounded bg-violet-100/70 text-violet-800 text-[10px] dark:bg-violet-900/40 dark:text-violet-300">
                          • {pt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'code_data') {
    const codeRes = tool.codeResult;
    const isSuccess = codeRes?.success ?? true;

    return (
      <div className="my-2 overflow-hidden rounded-xl border border-amber-200/80 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 text-xs shadow-xs">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2 font-medium text-amber-900 dark:text-amber-200">
            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Terminal className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold">Code & Data Engine</span>
            {isSuccess ? (
              <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                <CheckCircle2 className="h-3 w-3" />
                {codeRes?.executionTimeMs ? `${codeRes.executionTimeMs}ms` : 'Executed'}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[10px] text-rose-600 dark:text-rose-400 font-mono">
                <AlertCircle className="h-3 w-3" />
                Failed
              </span>
            )}
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs text-amber-800 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-900/50 transition-colors font-medium cursor-pointer"
            type="button"
          >
            <span>{isExpanded ? 'Hide Code' : 'View Code & Output'}</span>
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {isExpanded && (
          <div className="border-t border-amber-200/60 dark:border-amber-900/50 bg-stone-950 text-stone-100 font-mono text-[11px]">
            {/* Code Header */}
            <div className="flex items-center justify-between border-b border-stone-800 bg-stone-900 px-3 py-1.5 text-stone-400">
              <span className="flex items-center gap-1.5">
                <Code2 className="h-3 w-3 text-amber-400" />
                <span>JavaScript / Data Sandbox</span>
              </span>
              {codeRes?.code && (
                <button
                  onClick={() => handleCopyCode(codeRes.code)}
                  className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-stone-400 hover:bg-stone-800 hover:text-stone-200"
                  type="button"
                >
                  {codeCopied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{codeCopied ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </div>

            {/* Code Body */}
            {codeRes?.code && (
              <div className="p-3 overflow-x-auto max-h-48 border-b border-stone-800/80">
                <pre className="text-amber-200/90 whitespace-pre-wrap">{codeRes.code}</pre>
              </div>
            )}

            {/* Console logs */}
            {codeRes?.logs && codeRes.logs.length > 0 && (
              <div className="p-3 bg-stone-900/70 border-b border-stone-800/80">
                <p className="text-[10px] text-stone-400 font-semibold mb-1">CONSOLE OUTPUT:</p>
                <pre className="text-stone-300 whitespace-pre-wrap">{codeRes.logs.join('\n')}</pre>
              </div>
            )}

            {/* Output / Return Value */}
            <div className="p-3 bg-stone-900">
              <p className="text-[10px] text-stone-400 font-semibold mb-1">
                {isSuccess ? 'RETURNED VALUE:' : 'ERROR DETAILS:'}
              </p>
              {isSuccess ? (
                <pre className="text-emerald-400 whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {typeof codeRes?.output === 'object' 
                    ? JSON.stringify(codeRes.output, null, 2) 
                    : String(codeRes?.output ?? 'void')}
                </pre>
              ) : (
                <pre className="text-rose-400 whitespace-pre-wrap">
                  {codeRes?.error || 'Execution failed'}
                </pre>
              )}
            </div>

            {/* Tabular Data Summary if array of objects */}
            {codeRes?.dataSummary && codeRes.dataSummary.sampleRows && codeRes.dataSummary.sampleRows.length > 0 && (
              <div className="p-3 bg-stone-950 border-t border-stone-800">
                <div className="flex items-center gap-1.5 text-stone-300 font-semibold mb-2">
                  <TableIcon className="h-3.5 w-3.5 text-amber-400" />
                  <span>Structured Table Data ({codeRes.dataSummary.rowCount} rows)</span>
                </div>
                <div className="overflow-x-auto rounded border border-stone-800">
                  <table className="min-w-full divide-y divide-stone-800 text-[10px]">
                    <thead className="bg-stone-900">
                      <tr>
                        {codeRes.dataSummary.columns?.map((col, idx) => (
                          <th key={idx} className="px-2 py-1 text-left font-semibold text-stone-300">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-800 bg-stone-950 text-stone-200">
                      {codeRes.dataSummary.sampleRows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {codeRes.dataSummary?.columns?.map((col, cIdx) => (
                            <td key={cIdx} className="px-2 py-1 font-mono text-amber-200/80">
                              {String(row[col] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'decision_matrix') {
    const decision = tool.decisionResult;
    return (
      <div className="my-2">
        {decision ? (
          <DecisionCard decision={decision} />
        ) : (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 p-3 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-semibold">
              <Scale className="h-4 w-4 text-amber-600" />
              <span>Autonomous Decision Engine: "{tool.queryOrInput}"</span>
            </div>
            <span className="text-[10px] text-amber-700 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded-full font-medium">
              Evaluating
            </span>
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'action_planner') {
    const plan = tool.actionPlanResult;
    return (
      <div className="my-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30 p-3.5 text-xs shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-emerald-900 dark:text-emerald-200">
            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <ListTodo className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold">{plan?.title || 'Structured Action Roadmap'}</span>
            {plan?.timeHorizon && (
              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full font-medium">
                {plan.timeHorizon}
              </span>
            )}
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs text-emerald-800 hover:bg-emerald-200/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50 transition-colors font-medium cursor-pointer"
            type="button"
          >
            <span>{isExpanded ? 'Hide Steps' : 'View Action Steps'}</span>
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {plan?.summary && !isExpanded && (
          <p className="mt-1.5 text-[11px] text-emerald-800/90 dark:text-emerald-300 italic line-clamp-1">
            {plan.summary}
          </p>
        )}

        {isExpanded && plan?.phases && (
          <div className="mt-3 space-y-2.5 pt-2 border-t border-emerald-200/60 dark:border-emerald-900/50">
            {plan.phases.map((phase, pIdx) => (
              <div key={pIdx} className="rounded-lg bg-white/80 dark:bg-stone-900/70 p-2.5 border border-emerald-100 dark:border-stone-800">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-xs text-stone-900 dark:text-stone-100">
                    Phase {pIdx + 1}: {phase.phaseName}
                  </span>
                  {phase.timeline && (
                    <span className="text-[10px] text-stone-500 font-medium">
                      {phase.timeline}
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {phase.tasks.map((task, tIdx) => (
                    <div key={tIdx} className="flex items-start gap-1.5 text-[11px] text-stone-700 dark:text-stone-300">
                      <CheckCircle2 className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />
                      <span>{task.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'scholarly_docs') {
    const doc = tool.scholarlyDocResult;
    return (
      <div className="my-2 rounded-xl border border-sky-200/80 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30 p-3.5 text-xs shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-sky-950 dark:text-sky-100 min-w-0">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold truncate">{doc?.title || `Technical Reference: ${tool.queryOrInput}`}</span>
            {doc?.authority && (
              <span className="text-[10px] text-sky-800 dark:text-sky-300 bg-sky-200/60 dark:bg-sky-900/60 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0">
                {doc.authority}
              </span>
            )}
          </div>
          {doc?.referenceUrl && (
            <a
              href={doc.referenceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[11px] text-sky-700 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-200 shrink-0 font-medium"
            >
              <span>Canonical Spec</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {doc?.summary && (
          <p className="mt-2 text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">
            {doc.summary}
          </p>
        )}

        {doc?.keySpecifications && doc.keySpecifications.length > 0 && (
          <div className="mt-2.5 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-900 dark:text-sky-300">
              Specifications & Constraints
            </p>
            <ul className="space-y-0.5">
              {doc.keySpecifications.map((spec, sIdx) => (
                <li key={sIdx} className="flex items-start gap-1.5 text-[11px] text-stone-600 dark:text-stone-400">
                  <span className="text-sky-500 font-bold">•</span>
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {doc?.syntaxOrFormula && (
          <div className="mt-2.5 rounded-lg bg-stone-900 text-stone-100 p-2 font-mono text-[11px] overflow-x-auto">
            <code>{doc.syntaxOrFormula}</code>
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'image_gen' || tool.tool === 'photo_search') {
    const isRetrieved = tool.tool === 'photo_search' || tool.imageResult?.origin === 'retrieved';
    const imgInfo = tool.imageResult;
    const statusLabel =
      tool.status === 'running'
        ? isRetrieved
          ? 'Searching...'
          : 'Generating...'
        : tool.status === 'failed'
          ? 'Unavailable'
          : isRetrieved
            ? 'Retrieved • PNG / JPG'
            : 'Generated • PNG / JPG';

    return (
      <div
        className={`my-2 rounded-xl border p-3 text-xs shadow-xs ${
          isRetrieved
            ? 'border-sky-200/80 bg-sky-50/75 dark:border-sky-900/60 dark:bg-sky-950/30'
            : 'border-rose-200/80 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div
            className={`flex items-center gap-2 font-medium min-w-0 ${
              isRetrieved ? 'text-sky-950 dark:text-sky-100' : 'text-rose-950 dark:text-rose-100'
            }`}
          >
            <div
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                isRetrieved
                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              }`}
            >
              {isRetrieved ? <Globe className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            </div>
            <span className="font-semibold">
              {isRetrieved ? 'Retrieved Real Photograph' : 'Generated by Inans'}
            </span>
            <span
              className={`text-[11px] truncate max-w-xs sm:max-w-md ${
                isRetrieved ? 'text-sky-700/85 dark:text-sky-300' : 'text-rose-700/80 dark:text-rose-300'
              }`}
            >
              "{tool.queryOrInput}"
            </span>
          </div>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${
              isRetrieved
                ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
            }`}
          >
            {statusLabel}
          </span>
        </div>
        {tool.summary && (
          <p className="mt-1.5 text-[11px] text-stone-600 dark:text-stone-400">
            {tool.summary}
          </p>
        )}
        {isRetrieved && (imgInfo?.attribution || imgInfo?.sourceUrl) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-600 dark:text-stone-400">
            {imgInfo?.attribution && (
              <span>Source credit: {imgInfo.attribution}</span>
            )}
            {imgInfo?.sourceUrl && (
              <a
                href={imgInfo.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-sky-700 hover:underline dark:text-sky-300 font-medium"
              >
                <span>View Original File</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'phone_action' && tool.phoneActionResult) {
    return <PhoneActionCard tool={tool} />;
  }

  if (tool.tool === 'inans_app' && tool.inansAppResult) {
    const op = tool.inansAppResult;
    const isVoiceOp = op.operation === 'set_voice' || op.operation === 'set_voice_style';
    const cardTitle =
      op.operation === 'set_voice'
        ? (op.label || 'Voice Shifted')
        : op.operation === 'set_voice_style'
          ? (op.label || 'Vocal Style Adjusted')
          : (op.label || 'Inans App Action Executed');
    return (
      <div className="my-2 rounded-xl border border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-900/60 dark:bg-emerald-950/30 p-3 text-xs shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-emerald-950 dark:text-emerald-100 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              {isVoiceOp ? <Volume2 className="h-3.5 w-3.5" /> : <CheckSquare className="h-3.5 w-3.5" />}
            </div>
            <div className="min-w-0">
              <span className="font-semibold block truncate">{cardTitle}</span>
              {op.value && (
                <span className="text-[11px] text-emerald-700/90 dark:text-emerald-300 block truncate">
                  {op.value}
                </span>
              )}
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 shrink-0">
            {isVoiceOp ? 'Active' : 'Done'}
          </span>
        </div>
      </div>
    );
  }

  if (tool.tool === 'interactive_artifact' && tool.artifactResult) {
    return <InteractiveArtifactCard artifact={tool.artifactResult} />;
  }

  if (tool.tool === 'dialectical_analysis' && tool.dialecticalResult) {
    const dial = tool.dialecticalResult;
    return (
      <div className="my-2.5 rounded-2xl border border-teal-200/80 dark:border-teal-900/60 bg-white/95 dark:bg-stone-900/90 p-4 text-xs shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-stone-100 dark:border-stone-800 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400">
              <Scale className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-stone-900 dark:text-stone-100 block truncate">
                Dialectical Synthesis: {dial.topic}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 cursor-pointer shrink-0"
          >
            <span>{isExpanded ? 'Compact View' : 'Full Comparison'}</span>
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/60 p-3 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Thesis • {dial.thesis.stanceTitle}
            </div>
            <p className="text-[11px] text-stone-700 dark:text-stone-200 leading-relaxed">
              {dial.thesis.coreThesis}
            </p>
            {isExpanded && dial.thesis.strongestPoints?.length > 0 && (
              <ul className="space-y-1 pt-1 text-[11px] text-stone-600 dark:text-stone-400">
                {dial.thesis.strongestPoints.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-teal-500 font-bold">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/60 p-3 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Antithesis • {dial.antithesis.stanceTitle}
            </div>
            <p className="text-[11px] text-stone-700 dark:text-stone-200 leading-relaxed">
              {dial.antithesis.coreThesis}
            </p>
            {isExpanded && dial.antithesis.strongestPoints?.length > 0 && (
              <ul className="space-y-1 pt-1 text-[11px] text-stone-600 dark:text-stone-400">
                {dial.antithesis.strongestPoints.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-amber-500 font-bold">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-900/50 p-3 space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
            Higher-Order Synthesis
          </div>
          <p className="text-[11px] text-stone-800 dark:text-stone-200 leading-relaxed">
            {dial.synthesis}
          </p>
        </div>

        {isExpanded && dial.hiddenAssumptions && dial.hiddenAssumptions.length > 0 && (
          <div className="rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50 p-3 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
              <Lightbulb className="h-3 w-3" />
              <span>Hidden Assumptions & Blind Spots</span>
            </div>
            <ul className="space-y-1 text-[11px] text-stone-700 dark:text-stone-300">
              {dial.hiddenAssumptions.map((item, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'web_browser' && tool.webBrowserResult) {
    const wb = tool.webBrowserResult;
    return (
      <div className="my-2 rounded-xl border border-sky-200/90 bg-sky-50/60 dark:border-sky-900/60 dark:bg-sky-950/30 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Globe className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-stone-900 dark:text-stone-100 block truncate">
                {wb.title || 'Live Web Browser'}
              </span>
              <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300 block truncate">
                {wb.finalUrl || wb.url}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {wb.statusCode > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-stone-800 border border-sky-200 text-[10px] font-mono text-sky-700">
                HTTP {wb.statusCode} • {wb.wordCount}w
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-sky-700 hover:bg-sky-200/50 cursor-pointer"
            >
              {isExpanded ? 'Hide' : 'Inspect'}
            </button>
          </div>
        </div>
        {wb.error && <p className="text-[11px] text-rose-600 font-medium">{wb.error}</p>}
        {isExpanded && !wb.error && (
          <div className="space-y-2 pt-2 border-t border-sky-200/70">
            {wb.headings?.length > 0 && (
              <p className="text-[11px] text-stone-600">
                <span className="font-semibold">Headings:</span> {wb.headings.slice(0, 5).join(' • ')}
              </p>
            )}
            <pre className="whitespace-pre-wrap text-[11px] text-stone-700 bg-white/85 rounded-lg p-2.5 border border-sky-200/70 max-h-52 overflow-y-auto font-sans leading-relaxed">
              {wb.textContent}
            </pre>
            {wb.links?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {wb.links.slice(0, 6).map((lnk, idx) => (
                  <a
                    key={idx}
                    href={lnk.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-sky-200 text-[10px] text-sky-700 hover:border-sky-400 truncate max-w-[200px]"
                  >
                    <span className="truncate">{lnk.text || lnk.url}</span>
                    <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'python_interpreter' && tool.pythonResult) {
    const py = tool.pythonResult;
    return (
      <div className="my-2 rounded-xl border border-emerald-200/90 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-700">
              <Terminal className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-stone-900 dark:text-stone-100">
                {py.description || 'Python 3.11 Execution'}
              </span>
              <span className="ml-2 text-[10px] font-mono text-stone-500">
                {py.pythonVersion || 'Python 3.11'} • {py.executionTimeMs}ms
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                py.success ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
              }`}
            >
              {py.success ? 'OK' : 'Error'}
            </span>
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-emerald-800 hover:bg-emerald-200/50 cursor-pointer"
            >
              {isExpanded ? 'Hide Code' : 'View Code'}
            </button>
          </div>
        </div>
        {py.stdout && (
          <pre className="rounded-lg bg-stone-950 text-emerald-300 font-mono text-[11px] p-2.5 overflow-x-auto max-h-48 whitespace-pre-wrap">
            {py.stdout}
          </pre>
        )}
        {(py.stderr || py.error) && (
          <pre className="rounded-lg bg-stone-950 text-rose-400 font-mono text-[11px] p-2.5 overflow-x-auto max-h-36 whitespace-pre-wrap">
            {py.stderr || py.error}
          </pre>
        )}
        {isExpanded && (
          <div className="relative">
            <button
              type="button"
              onClick={() => handleCopyCode(py.code)}
              className="absolute right-2 top-2 px-2 py-0.5 rounded bg-stone-800 text-stone-200 text-[10px] cursor-pointer"
            >
              {codeCopied ? 'Copied' : 'Copy'}
            </button>
            <pre className="rounded-lg bg-stone-900 text-stone-200 font-mono text-[11px] p-2.5 pr-16 overflow-x-auto max-h-56 whitespace-pre-wrap">
              {py.code}
            </pre>
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'file_search' && tool.fileSearchResult) {
    const fsRes = tool.fileSearchResult;
    return (
      <div className="my-2 rounded-xl border border-amber-200/90 bg-amber-50/50 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileSearch className="h-4 w-4 text-amber-600 shrink-0" />
            <span className="font-bold text-stone-900">File Search: "{fsRes.query}"</span>
            <span className="text-[10px] text-stone-500">
              {fsRes.matches.length} match(es) / {fsRes.totalIndexedFiles} indexed
            </span>
          </div>
          {fsRes.matches.length > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Collapse' : 'Show Matches'}
            </button>
          )}
        </div>
        {isExpanded && fsRes.matches.length > 0 && (
          <div className="space-y-1.5 pt-1.5 border-t border-amber-200/70">
            {fsRes.matches.map((m) => (
              <div key={m.id} className="rounded-lg bg-white p-2 border border-amber-200/80 text-[11px]">
                <div className="flex justify-between font-semibold text-stone-800">
                  <span>{m.name}</span>
                  <span className="text-[10px] text-stone-400">{m.source} • {m.lineCount} lines</span>
                </div>
                {m.snippets?.slice(0, 2).map((snip, idx) => (
                  <p key={idx} className="text-[10px] font-mono text-stone-600 mt-1 truncate">{snip}</p>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'file_reader' && tool.fileReaderResult) {
    const fr = tool.fileReaderResult;
    return (
      <div className="my-2 rounded-xl border border-orange-200/90 bg-orange-50/40 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 text-orange-600 shrink-0" />
            <span className="font-bold text-stone-900 truncate">{fr.name}</span>
            {!fr.error && (
              <span className="text-[10px] font-mono text-stone-500">
                Lines {fr.startLine}–{fr.endLine} / {fr.totalLines}
              </span>
            )}
          </div>
          {!fr.error && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-orange-700 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide Content' : 'Read Slice'}
            </button>
          )}
        </div>
        {fr.error && <p className="text-[11px] text-rose-600">{fr.error}</p>}
        {isExpanded && !fr.error && (
          <pre className="rounded-lg bg-stone-950 text-stone-100 font-mono text-[11px] p-2.5 max-h-56 overflow-auto whitespace-pre-wrap">
            {fr.content}
          </pre>
        )}
      </div>
    );
  }

  if (tool.tool === 'personal_context' && tool.personalContextResult) {
    const pc = tool.personalContextResult;
    return (
      <div className="my-2 rounded-xl border border-violet-200/90 bg-violet-50/50 p-3 text-xs shadow-xs space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-violet-600 shrink-0" />
            <span className="font-bold text-stone-900">
              Personal Context ({pc.action})
            </span>
          </div>
          <span className="text-[10px] text-violet-700 font-semibold">
            {pc.matchedMemories?.length ?? 0} memories matched
          </span>
        </div>
        {pc.savedNote && (
          <p className="text-[11px] text-emerald-700 font-medium">Saved: {pc.savedNote}</p>
        )}
        {pc.profileSummary?.name && (
          <p className="text-[11px] text-stone-600">
            User: <span className="font-semibold text-stone-800">{pc.profileSummary.name}</span>
            {pc.profileSummary.role ? ` (${pc.profileSummary.role})` : ''}
          </p>
        )}
      </div>
    );
  }

  if (tool.tool === 'gmail_workspace' && tool.workspaceGmailResult) {
    const gm = tool.workspaceGmailResult;
    return (
      <div className="my-2 rounded-xl border border-rose-200/90 bg-rose-50/40 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-rose-600 shrink-0" />
            <span className="font-bold text-stone-900">Gmail ({gm.action})</span>
            {gm.messages && <span className="text-[10px] text-stone-500">{gm.messages.length} message(s)</span>}
          </div>
          {gm.messages && gm.messages.length > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide' : 'View Mail'}
            </button>
          )}
        </div>
        {gm.needsAuth && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-rose-200">
            <span className="text-[11px] text-stone-700">
              {gm.authMessage || 'Sign in with Google to authorize temporary Gmail access.'}
            </span>
            <GoogleSignInButton onClick={handleWorkspaceSignIn} disabled={wsAuthBusy} />
          </div>
        )}
        {gm.pendingConfirmation && (
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-bold text-amber-950">{gm.pendingConfirmation.title}</p>
                <p className="text-[11px] text-amber-800">{gm.pendingConfirmation.description}</p>
              </div>
            </div>
            {onConfirmWorkspaceAction && (
              <button
                type="button"
                onClick={() => onConfirmWorkspaceAction(gm.pendingConfirmation!)}
                className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Review &amp; Confirm Send
              </button>
            )}
          </div>
        )}
        {gm.error && <p className="text-[11px] text-rose-600">{gm.error}</p>}
        {isExpanded && gm.messages && gm.messages.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-rose-200/70">
            {gm.messages.map((m) => (
              <div key={m.id} className="p-2 rounded-lg bg-white border border-rose-200/70 text-[11px]">
                <p className="font-bold text-stone-900">{m.subject}</p>
                <p className="text-[10px] text-stone-500">{m.from} • {m.date}</p>
                <p className="text-stone-600 mt-0.5">{m.bodyText || m.snippet}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'google_calendar' && tool.workspaceCalendarResult) {
    const cal = tool.workspaceCalendarResult;
    return (
      <div className="my-2 rounded-xl border border-sky-200/90 bg-sky-50/40 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-sky-600 shrink-0" />
            <span className="font-bold text-stone-900">Google Calendar ({cal.action})</span>
            {cal.events && <span className="text-[10px] text-stone-500">{cal.events.length} event(s)</span>}
          </div>
          {cal.events && cal.events.length > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide' : 'View Events'}
            </button>
          )}
        </div>
        {cal.needsAuth && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-sky-200">
            <span className="text-[11px] text-stone-700">
              {cal.authMessage || 'Sign in with Google to authorize temporary Calendar access.'}
            </span>
            <GoogleSignInButton onClick={handleWorkspaceSignIn} disabled={wsAuthBusy} />
          </div>
        )}
        {cal.pendingConfirmation && (
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
            <p className="font-bold text-amber-950">{cal.pendingConfirmation.title}</p>
            <p className="text-[11px] text-amber-800">{cal.pendingConfirmation.description}</p>
            {onConfirmWorkspaceAction && (
              <button
                type="button"
                onClick={() => onConfirmWorkspaceAction(cal.pendingConfirmation!)}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Review &amp; Confirm Calendar Change
              </button>
            )}
          </div>
        )}
        {cal.error && <p className="text-[11px] text-rose-600">{cal.error}</p>}
        {isExpanded && cal.events && cal.events.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-sky-200/70">
            {cal.events.map((ev) => (
              <div key={ev.id} className="p-2 rounded-lg bg-white border border-sky-200/70 text-[11px]">
                <p className="font-bold text-stone-900">{ev.summary}</p>
                <p className="text-[10px] font-mono text-sky-700">{ev.start} → {ev.end}</p>
                {ev.location && <p className="text-[10px] text-stone-500">{ev.location}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'google_contacts' && tool.workspaceContactsResult) {
    const ct = tool.workspaceContactsResult;
    return (
      <div className="my-2 rounded-xl border border-emerald-200/90 bg-emerald-50/40 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-bold text-stone-900">Google Contacts ({ct.action})</span>
            {ct.contacts && <span className="text-[10px] text-stone-500">{ct.contacts.length} contact(s)</span>}
          </div>
          {ct.contacts && ct.contacts.length > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide' : 'View Contacts'}
            </button>
          )}
        </div>
        {ct.needsAuth && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-emerald-200">
            <span className="text-[11px] text-stone-700">
              {ct.authMessage || 'Sign in with Google to authorize temporary Contacts access.'}
            </span>
            <GoogleSignInButton onClick={handleWorkspaceSignIn} disabled={wsAuthBusy} />
          </div>
        )}
        {ct.pendingConfirmation && (
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
            <p className="font-bold text-amber-950">{ct.pendingConfirmation.title}</p>
            <p className="text-[11px] text-amber-800">{ct.pendingConfirmation.description}</p>
            {onConfirmWorkspaceAction && (
              <button
                type="button"
                onClick={() => onConfirmWorkspaceAction(ct.pendingConfirmation!)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Review &amp; Confirm Contact
              </button>
            )}
          </div>
        )}
        {ct.error && <p className="text-[11px] text-rose-600">{ct.error}</p>}
        {isExpanded && ct.contacts && ct.contacts.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-emerald-200/70">
            {ct.contacts.map((person, idx) => (
              <div key={person.resourceName || idx} className="p-2 rounded-lg bg-white border border-emerald-200/70 text-[11px]">
                <p className="font-bold text-stone-900">{person.name}</p>
                {person.emails?.length > 0 && <p className="font-mono text-[10px] text-stone-600">{person.emails.join(', ')}</p>}
                {person.phones?.length > 0 && <p className="font-mono text-[10px] text-stone-500">{person.phones.join(', ')}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'automation' && tool.automationResult) {
    const auto = tool.automationResult;
    return (
      <div className="my-2 rounded-xl border border-amber-200/90 bg-amber-50/50 p-3 text-xs shadow-xs space-y-1.5">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-600 shrink-0" />
          <span className="font-bold text-stone-900">Automations ({auto.operation})</span>
        </div>
        <p className="text-[11px] text-stone-700">{auto.message}</p>
      </div>
    );
  }

  if (tool.tool === 'plugin_integration' && tool.pluginResult) {
    const plug = tool.pluginResult;
    return (
      <div className="my-2 rounded-xl border border-indigo-200/90 bg-indigo-50/40 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Plug className="h-4 w-4 text-indigo-600 shrink-0" />
            <span className="font-bold text-stone-900 truncate">
              Plugin: {plug.pluginName} ({plug.operation})
            </span>
          </div>
          {plug.responseData && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide JSON' : 'View JSON'}
            </button>
          )}
        </div>
        {plug.error && <p className="text-[11px] text-rose-600">{plug.error}</p>}
        {isExpanded && plug.responseData && (
          <pre className="rounded-lg bg-stone-950 text-indigo-200 font-mono text-[10px] p-2.5 max-h-48 overflow-auto whitespace-pre-wrap">
            {JSON.stringify(plug.responseData, null, 2)}
          </pre>
        )}
      </div>
    );
  }

  if (tool.tool === 'computer_use' && tool.computerUseResult) {
    const cu = tool.computerUseResult;
    return (
      <div className="my-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-stone-700 shrink-0" />
            <span className="font-bold text-stone-900">{cu.title}</span>
          </div>
          {(cu.steps?.length || cu.pageInspection) && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-stone-700 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide Steps' : 'View Details'}
            </button>
          )}
        </div>
        {cu.boundaryNote && <p className="text-[11px] text-stone-600">{cu.boundaryNote}</p>}
        {isExpanded && cu.steps && cu.steps.length > 0 && (
          <ol className="space-y-1 text-[11px] pt-1 border-t border-stone-200">
            {cu.steps.map((s) => (
              <li key={s.stepNumber} className="text-stone-700">
                <span className="font-bold">{s.stepNumber}. {s.action}:</span> {s.target} — {s.detail}
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  }

  if (tool.tool === 'function_calling' && tool.functionCatalogResult) {
    const cat = tool.functionCatalogResult;
    return (
      <div className="my-2 rounded-xl border border-orange-200/90 bg-orange-50/40 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-orange-600 shrink-0" />
            <span className="font-bold text-stone-900">
              Active Gemini Function Calling Catalog ({cat.totalActive} / {cat.tools.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[11px] font-semibold text-orange-700 hover:underline cursor-pointer"
          >
            {isExpanded ? 'Hide List' : 'Inspect All'}
          </button>
        </div>
        {isExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-orange-200/70">
            {cat.tools.map((t) => (
              <div key={t.id} className="px-2 py-1.5 rounded-lg bg-white border border-stone-200 text-[10px] flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-stone-800 truncate">{t.functionName}()</span>
                <span className={`px-1.5 py-0.5 rounded font-bold ${t.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>
                  {t.enabled ? 'ON' : 'OFF'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'code_grep' && tool.codeGrepResult) {
    const g = tool.codeGrepResult;
    return (
      <div className="my-2 rounded-xl border border-cyan-200/80 bg-cyan-50/70 dark:border-cyan-900/50 dark:bg-cyan-950/25 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-cyan-950 dark:text-cyan-200">
            <FileSearch className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <span>Code &amp; Line Grep: "{g.pattern}"</span>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            {g.totalMatches} match{g.totalMatches === 1 ? '' : 'es'} {isExpanded ? '▾' : '▸'}
          </button>
        </div>
        {g.error && <p className="text-[11px] text-rose-600">{g.error}</p>}
        {isExpanded && g.matches.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-cyan-200/70 dark:border-cyan-900/50 max-h-60 overflow-auto">
            {g.matches.slice(0, 15).map((m, idx) => (
              <div key={idx} className="rounded-lg bg-white/95 dark:bg-stone-900 border border-cyan-200/70 dark:border-stone-800 p-2 font-mono text-[11px]">
                <div className="text-[10px] font-bold text-cyan-700 dark:text-cyan-400 mb-0.5">
                  {m.fileName}:{m.lineNumber}
                </div>
                <div className="text-stone-800 dark:text-stone-200 whitespace-pre-wrap break-all">{m.lineText}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'file_editor' && tool.fileEditorResult) {
    const ed = tool.fileEditorResult;
    return (
      <div className="my-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/25 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-emerald-950 dark:text-emerald-200">
            <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>{ed.note}</span>
          </div>
          {ed.diffPreview && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide Diff' : 'View Diff'}
            </button>
          )}
        </div>
        {ed.error && <p className="text-[11px] text-rose-600">{ed.error}</p>}
        {isExpanded && ed.diffPreview && (
          <pre className="p-2.5 rounded-lg bg-stone-950 text-stone-200 font-mono text-[10px] overflow-auto max-h-56 whitespace-pre-wrap">
            {ed.diffPreview}
          </pre>
        )}
      </div>
    );
  }

  if (tool.tool === 'data_transformer' && tool.dataTransformResult) {
    const dt = tool.dataTransformResult;
    return (
      <div className="my-2 rounded-xl border border-amber-200/80 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/25 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-amber-950 dark:text-amber-200">
            <TableIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>Structured Data ({dt.inputFormat} → {dt.outputFormat} • {dt.rowCount} rows)</span>
          </div>
          {dt.formattedOutput && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Collapse' : 'Inspect Output'}
            </button>
          )}
        </div>
        {dt.error && <p className="text-[11px] text-rose-600">{dt.error}</p>}
        {isExpanded && dt.formattedOutput && (
          <pre className="p-2.5 rounded-lg bg-stone-950 text-stone-200 font-mono text-[10px] overflow-auto max-h-56 whitespace-pre-wrap">
            {dt.formattedOutput}
          </pre>
        )}
      </div>
    );
  }

  if (tool.tool === 'link_verifier' && tool.linkVerifierResult) {
    const lv = tool.linkVerifierResult;
    return (
      <div className="my-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 dark:border-indigo-900/50 dark:bg-indigo-950/25 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-indigo-950 dark:text-indigo-200">
            <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Verified {lv.reachableCount}/{lv.checkedCount} Live Reference Link(s)</span>
          </div>
          {lv.results.length > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              {isExpanded ? 'Hide Details' : 'Details'}
            </button>
          )}
        </div>
        {isExpanded && (
          <div className="space-y-1.5 pt-1 border-t border-indigo-200/70 dark:border-indigo-900/50">
            {lv.results.map((r, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 rounded-lg bg-white/95 dark:bg-stone-900 border border-indigo-200/70 dark:border-stone-800 px-2.5 py-1.5 text-[11px]">
                <div className="min-w-0">
                  <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">{r.title || r.url}</div>
                  <div className="text-[10px] text-stone-500 font-mono truncate">{r.finalUrl || r.url}</div>
                </div>
                <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${r.reachable ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {r.reachable ? `HTTP ${r.statusCode}` : (r.error ? 'ERR' : `HTTP ${r.statusCode || '?'}`)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'knowledge_domain' && tool.knowledgeDomainResult) {
    const kd = tool.knowledgeDomainResult;
    return (
      <div className="my-2 rounded-xl border border-orange-200/80 bg-orange-50/70 dark:border-orange-900/50 dark:bg-orange-950/25 p-3 text-xs shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-orange-950 dark:text-orange-200 min-w-0">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-orange-500/15 text-orange-600 dark:text-orange-400">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span className="truncate">
              {kd.totalDomainsInBrain || 510}-Domain Knowledge Bridge ({kd.matchedDomains.length} domain{kd.matchedDomains.length === 1 ? '' : 's'} active)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[11px] font-semibold text-orange-700 dark:text-orange-300 hover:underline cursor-pointer shrink-0"
          >
            {isExpanded ? 'Hide Details' : 'Inspect Domains'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {kd.matchedDomains.slice(0, 6).map((dom) => (
            <span
              key={dom.id}
              className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-stone-900 border border-orange-200/70 dark:border-orange-900/50 text-[10px] font-medium text-stone-800 dark:text-stone-200"
            >
              Part {dom.partNumber}: {dom.name}
            </span>
          ))}
        </div>

        {isExpanded && (
          <div className="space-y-2 pt-2 border-t border-orange-200/70 dark:border-orange-900/40">
            {kd.matchedDomains.map((dom) => (
              <div key={dom.id} className="rounded-lg bg-white/95 dark:bg-stone-900 p-2.5 border border-orange-200/70 dark:border-stone-800 space-y-1 text-[11px]">
                <div className="font-bold text-stone-900 dark:text-stone-100">
                  Part {dom.partNumber} ({dom.partTitle}) — {dom.name}
                </div>
                <div className="text-stone-600 dark:text-stone-300">
                  <span className="font-semibold">Mechanics:</span> {dom.coreMechanics}
                </div>
                <div className="text-stone-600 dark:text-stone-300">
                  <span className="font-semibold">Architectures:</span> {dom.keyArchitectures}
                </div>
                <div className="text-amber-700 dark:text-amber-300">
                  <span className="font-semibold">Trade-offs:</span> {dom.tradeOffsAndPitfalls}
                </div>
              </div>
            ))}
            {kd.recommendedTools.length > 0 && (
              <div className="text-[10px] text-stone-600 dark:text-stone-400">
                <span className="font-bold uppercase tracking-wider text-orange-800 dark:text-orange-300">Mapped Active Tools: </span>
                {kd.recommendedTools.map((t) => t.functionName).join(', ')}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (tool.tool === 'memory_recall' && tool.memoryRecallResult) {
    const mr = tool.memoryRecallResult;
    const activeSet = new Set(mr.sourcesUsed || []);
    return (
      <div className="my-2 rounded-xl border border-indigo-200/80 bg-indigo-50/60 dark:border-indigo-900/50 dark:bg-indigo-950/25 p-3 text-xs shadow-2xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-indigo-950 dark:text-indigo-200 min-w-0">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <History className="h-3.5 w-3.5" />
            </div>
            <span className="truncate">
              Discussion Recall ({mr.savedSessionSummaries.length} chat{mr.savedSessionSummaries.length === 1 ? '' : 's'} · {mr.memoryItems.length} memor{mr.memoryItems.length === 1 ? 'y' : 'ies'} · {mr.sourcesUsed.length}/{ALL_RECALL_SOURCE_NAMES.length} sources)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer shrink-0"
          >
            <span>{isExpanded ? 'Hide Recall' : 'Inspect Recall'}</span>
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        <p className="text-[10px] text-indigo-800/80 dark:text-indigo-300/80 leading-relaxed line-clamp-2">
          {mr.sourcesUsed.join(' · ')}
        </p>

        {isExpanded && (
          <div className="space-y-2.5 pt-2 border-t border-indigo-200/70 dark:border-indigo-900/40">
            {mr.crossConversationInsights && mr.crossConversationInsights.length > 0 && (
              <div className="rounded-lg bg-white/95 dark:bg-stone-900 border border-indigo-200/60 dark:border-stone-800 p-2.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Reasoning &amp; Information Synthesis
                </div>
                <ul className="space-y-1 text-[11px] text-stone-700 dark:text-stone-300">
                  {mr.crossConversationInsights.map((insight, idx) => (
                    <li key={idx} className="leading-relaxed">• {insight}</li>
                  ))}
                </ul>
              </div>
            )}

            {mr.currentThreadSummary && mr.currentThreadSummary.earlierMessagesCount > 0 && (
              <div className="rounded-lg bg-white/95 dark:bg-stone-900 border border-indigo-200/60 dark:border-stone-800 p-2.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Current Conversation Context ({mr.currentThreadSummary.earlierMessagesCount} earlier turns)
                </div>
                <p className="text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">
                  {mr.currentThreadSummary.earlierTopicsSummary}
                </p>
              </div>
            )}

            {mr.savedSessionSummaries.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Saved Conversation Summaries ({mr.savedSessionSummaries.length} of {mr.totalSavedSessionsScanned})
                </div>
                {mr.savedSessionSummaries.map((sess) => (
                  <div
                    key={sess.sessionId}
                    className="rounded-lg bg-white/95 dark:bg-stone-900 border border-indigo-200/60 dark:border-stone-800 p-2.5 space-y-1 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900 dark:text-stone-100 truncate">{sess.title}</span>
                      <span className="text-[10px] text-stone-500 dark:text-stone-400 shrink-0 tabular-nums">
                        {formatShortRecallDate(sess.updatedAt)} · {sess.messageCount} msgs
                      </span>
                    </div>
                    <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{sess.summary}</p>
                    {sess.matchedExcerpts && sess.matchedExcerpts.length > 0 && (
                      <div className="pt-1 mt-1 border-t border-stone-100 dark:border-stone-800 space-y-0.5 text-[10px] text-stone-500 dark:text-stone-400">
                        {sess.matchedExcerpts.slice(0, 2).map((ex, eIdx) => (
                          <p key={eIdx} className="truncate">
                            <span className="font-semibold text-stone-700 dark:text-stone-300">
                              {ex.role === 'user' ? 'You' : 'Inans'}:
                            </span>{' '}
                            {ex.text}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {mr.memoryItems.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Memory &amp; Personal Context
                </div>
                <div className="rounded-lg bg-white/95 dark:bg-stone-900 border border-indigo-200/60 dark:border-stone-800 divide-y divide-stone-100 dark:divide-stone-800">
                  {mr.memoryItems.slice(0, 6).map((mem, mIdx) => (
                    <div key={mIdx} className="px-2.5 py-1.5 text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">
                      {mem.title ? <span className="font-semibold text-stone-900 dark:text-stone-100">{mem.title}: </span> : null}
                      {mem.text}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Recall Sources Checked ({ALL_RECALL_SOURCE_NAMES.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px]">
                {ALL_RECALL_SOURCE_NAMES.map((srcName) => {
                  const isActive = activeSet.has(srcName);
                  return (
                    <div
                      key={srcName}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
                        isActive
                          ? 'bg-white/95 dark:bg-stone-900 border-indigo-200/70 dark:border-indigo-900/50 text-stone-800 dark:text-stone-200 font-medium'
                          : 'bg-stone-100/60 dark:bg-stone-900/40 border-stone-200/50 dark:border-stone-800 text-stone-400 dark:text-stone-500'
                      }`}
                    >
                      <CheckCircle2 className={`h-3 w-3 shrink-0 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-stone-300 dark:text-stone-600'}`} />
                      <span className="truncate">{srcName}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

function InteractiveArtifactCard({ artifact }: { artifact: NonNullable<ToolInvocation['artifactResult']> }) {
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [isExpandedHeight, setIsExpandedHeight] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.htmlCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleDownloadHtml = () => {
    try {
      const blob = new Blob([artifact.htmlCode], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (artifact.title || 'inans-artifact').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      a.href = url;
      a.download = `${slug || 'inans-artifact'}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {}
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-2xl border border-stone-200/90 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-sm text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-stone-100 dark:border-stone-800 bg-stone-50/90 dark:bg-stone-900">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400">
            <Wand2 className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-stone-900 dark:text-stone-100 block truncate">
              {artifact.title}
            </span>
            <span className="text-[10px] text-stone-500 dark:text-stone-400 block truncate">
              {artifact.description}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
              viewMode === 'preview'
                ? 'bg-stone-900 text-white dark:bg-fuchsia-600'
                : 'text-stone-600 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('code')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
              viewMode === 'code'
                ? 'bg-stone-900 text-white dark:bg-fuchsia-600'
                : 'text-stone-600 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Code2 className="h-3 w-3" />
            <span>Code</span>
          </button>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:bg-stone-800 cursor-pointer"
            title="Reload interactive preview"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsExpandedHeight((h) => !h)}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:bg-stone-800 cursor-pointer"
            title={isExpandedHeight ? 'Collapse preview height' : 'Expand preview height'}
          >
            {isExpandedHeight ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:bg-stone-800 cursor-pointer"
            title="Copy HTML code"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:bg-stone-800 cursor-pointer"
            title="Download standalone .html file"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {viewMode === 'preview' ? (
        <div className="bg-stone-950 w-full">
          <iframe
            key={reloadNonce}
            title={artifact.title}
            sandbox="allow-scripts"
            srcDoc={artifact.htmlCode}
            className={`w-full border-0 transition-all ${isExpandedHeight ? 'h-[540px]' : 'h-[360px]'}`}
          />
        </div>
      ) : (
        <pre className="p-3.5 bg-stone-950 text-stone-200 font-mono text-[11px] overflow-auto max-h-[380px] whitespace-pre-wrap">
          {artifact.htmlCode}
        </pre>
      )}
    </div>
  );
}

function PhoneActionCard({ tool }: { tool: ToolInvocation }) {
  const action = tool.phoneActionResult!;
  const [recipientOverride, setRecipientOverride] = useState<string>(action.recipient || '');
  const [contactLabel, setContactLabel] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [shareState, setShareState] = useState<'idle' | 'shared' | 'copied'>('idle');

  const launchUrl = buildPhoneLaunchUrl(action, recipientOverride);
  const needsRecipient = ['call', 'sms', 'whatsapp', 'email'].includes(action.actionType);
  const isHttpLink = Boolean(launchUrl && /^https?:\/\//i.test(launchUrl));

  const actionMeta: Record<string, { label: string; buttonText: string; icon: React.ReactNode; accent: string }> = {
    call: { label: 'Phone Dialer', buttonText: 'Call Now', icon: <Phone className="h-3.5 w-3.5" />, accent: 'bg-emerald-500/15 text-emerald-600 border-emerald-200/80' },
    sms: { label: 'Messages / SMS', buttonText: 'Open Messages', icon: <MessageCircle className="h-3.5 w-3.5" />, accent: 'bg-sky-500/15 text-sky-600 border-sky-200/80' },
    whatsapp: { label: 'WhatsApp', buttonText: 'Open WhatsApp', icon: <Send className="h-3.5 w-3.5" />, accent: 'bg-green-500/15 text-green-600 border-green-200/80' },
    email: { label: 'Email App', buttonText: 'Open Mail App', icon: <Mail className="h-3.5 w-3.5" />, accent: 'bg-indigo-500/15 text-indigo-600 border-indigo-200/80' },
    maps: { label: 'Maps & Navigation', buttonText: 'Open Maps', icon: <MapPin className="h-3.5 w-3.5" />, accent: 'bg-rose-500/15 text-rose-600 border-rose-200/80' },
    calendar: { label: 'Calendar Event', buttonText: 'Add to Google Calendar', icon: <Calendar className="h-3.5 w-3.5" />, accent: 'bg-violet-500/15 text-violet-600 border-violet-200/80' },
    reminder: { label: 'Phone Reminder & Chime', buttonText: 'Reminder Scheduled', icon: <Bell className="h-3.5 w-3.5" />, accent: 'bg-amber-500/15 text-amber-600 border-amber-200/80' },
    youtube: { label: 'YouTube', buttonText: 'Open YouTube', icon: <Play className="h-3.5 w-3.5" />, accent: 'bg-red-500/15 text-red-600 border-red-200/80' },
    spotify: { label: 'Spotify', buttonText: 'Open Spotify', icon: <Music className="h-3.5 w-3.5" />, accent: 'bg-green-500/15 text-green-600 border-green-200/80' },
    telegram: { label: 'Telegram', buttonText: 'Open Telegram', icon: <Send className="h-3.5 w-3.5" />, accent: 'bg-sky-500/15 text-sky-600 border-sky-200/80' },
    share: { label: 'Phone Share Sheet', buttonText: 'Share to Phone App', icon: <Share2 className="h-3.5 w-3.5" />, accent: 'bg-orange-500/15 text-orange-600 border-orange-200/80' },
    copy: { label: 'Clipboard', buttonText: 'Copy Text', icon: <Copy className="h-3.5 w-3.5" />, accent: 'bg-stone-500/15 text-stone-700 border-stone-200/80' },
    web_url: { label: 'App / Web Link', buttonText: 'Open Link', icon: <ExternalLink className="h-3.5 w-3.5" />, accent: 'bg-orange-500/15 text-orange-600 border-orange-200/80' },
    pick_contact: { label: 'Phone Contacts', buttonText: 'Pick Contact', icon: <UserPlus className="h-3.5 w-3.5" />, accent: 'bg-blue-500/15 text-blue-600 border-blue-200/80' }
  };

  const meta = actionMeta[action.actionType] || actionMeta.web_url;
  const textToCopy = action.messageOrBody || action.queryOrLocation || recipientOverride || action.title;

  const handlePickContact = async () => {
    const picked = await pickPhoneContact();
    if (!picked) return;
    if (action.actionType === 'email' && picked.email) {
      setRecipientOverride(picked.email);
    } else if (picked.tel) {
      setRecipientOverride(picked.tel);
    } else if (picked.email) {
      setRecipientOverride(picked.email);
    }
    if (picked.name) setContactLabel(picked.name);
  };

  const handleCopy = async () => {
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleShare = async () => {
    const res = await shareViaPhoneSheet({
      title: action.subject || action.title,
      text: action.messageOrBody || action.queryOrLocation || action.title,
      url: isHttpLink ? launchUrl : undefined
    });
    if (res !== 'failed') {
      setShareState(res);
      setTimeout(() => setShareState('idle'), 2000);
    }
  };

  return (
    <div className="my-2 rounded-xl border border-orange-200/80 bg-white/95 dark:border-orange-900/50 dark:bg-stone-900/90 p-3 text-xs shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${meta.accent}`}>
            {meta.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-stone-900 dark:text-stone-100 truncate">
                {action.title || meta.label}
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300 shrink-0">
                {meta.label}
              </span>
            </div>
            {(recipientOverride || contactLabel) && (
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                To: {contactLabel ? `${contactLabel} (${recipientOverride})` : recipientOverride}
              </p>
            )}
          </div>
        </div>
        <Smartphone className="h-3.5 w-3.5 text-orange-500 shrink-0" />
      </div>

      {(action.subject || action.messageOrBody || action.queryOrLocation) && (
        <div className="mt-2 rounded-lg bg-stone-50 dark:bg-stone-800/70 border border-stone-200/70 dark:border-stone-700/60 p-2 text-[11px] text-stone-700 dark:text-stone-200 space-y-1">
          {action.subject && (
            <p className="font-semibold text-stone-900 dark:text-stone-100">
              Subject: {action.subject}
            </p>
          )}
          {action.queryOrLocation && (
            <p className="text-stone-600 dark:text-stone-300">
              Query / Location: {action.queryOrLocation}
            </p>
          )}
          {action.messageOrBody && (
            <p className="whitespace-pre-wrap leading-relaxed">{action.messageOrBody}</p>
          )}
        </div>
      )}

      {needsRecipient && !recipientOverride && (
        <div className="mt-2 flex items-center gap-1.5">
          <input
            type="text"
            value={recipientOverride}
            onChange={(e) => setRecipientOverride(e.target.value)}
            placeholder={action.actionType === 'email' ? 'Enter email address...' : 'Enter phone number (e.g. +1...)'}
            className="flex-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 px-2.5 py-1.5 text-[11px] text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-orange-400"
          />
          {isContactPickerSupported() && (
            <button
              type="button"
              onClick={handlePickContact}
              className="flex items-center gap-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-200 cursor-pointer shrink-0"
            >
              <UserPlus className="h-3 w-3" />
              <span>Contacts</span>
            </button>
          )}
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {launchUrl && action.actionType !== 'reminder' && action.actionType !== 'copy' && action.actionType !== 'share' && action.actionType !== 'pick_contact' && (
          <a
            href={launchUrl}
            target={isHttpLink ? '_blank' : undefined}
            rel={isHttpLink ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 text-[11px] font-semibold shadow-2xs transition-colors"
          >
            {meta.icon}
            <span>{meta.buttonText}</span>
          </a>
        )}

        {action.actionType === 'calendar' && (
          <button
            type="button"
            onClick={() => downloadCalendarIcs(action)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-800 px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>Save .ics (Apple/Android)</span>
          </button>
        )}

        {action.actionType === 'pick_contact' && isContactPickerSupported() && (
          <button
            type="button"
            onClick={handlePickContact}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Choose Phone Contact</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 hover:bg-stone-100 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer"
        >
          <Share2 className="h-3 w-3" />
          <span>{shareState === 'shared' ? 'Shared' : shareState === 'copied' ? 'Copied' : 'Share to App'}</span>
        </button>

        {textToCopy && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 hover:bg-stone-100 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
