import React, { useState } from 'react';
import { AlertCircle, Check, ChevronRight, Loader2, Wrench } from 'lucide-react';
import type { ToolInvocation, ToolType, WorkspacePendingConfirmation } from '../types';
import { ToolInvocationCard } from './ToolInvocationCard';

export function isPrimaryVisibleTool(toolItem: ToolInvocation): boolean {
  return (
    toolItem.tool === 'interactive_artifact' ||
    toolItem.tool === 'phone_action' ||
    (toolItem.tool === 'memory_recall' && Boolean(toolItem.memoryRecallResult)) ||
    Boolean(
      toolItem.workspaceGmailResult?.needsAuth ||
        toolItem.workspaceGmailResult?.pendingConfirmation ||
        toolItem.workspaceCalendarResult?.needsAuth ||
        toolItem.workspaceCalendarResult?.pendingConfirmation ||
        toolItem.workspaceContactsResult?.needsAuth ||
        toolItem.workspaceContactsResult?.pendingConfirmation
    )
  );
}

const HIDDEN_INTERNAL_TOOLS = new Set<ToolType>(['knowledge_domain', 'inans_app']);

const TOOL_ACTION_LABELS: Partial<Record<ToolType, { active: string; done: string }>> = {
  web_search: { active: 'Searching web', done: 'Searched web' },
  web_browser: { active: 'Reading page', done: 'Read page' },
  social_search: { active: 'Checking discussions', done: 'Checked discussions' },
  academic_search: { active: 'Searching papers', done: 'Searched papers' },
  scholarly_docs: { active: 'Checking docs', done: 'Checked docs' },
  wikipedia: { active: 'Checking reference', done: 'Checked reference' },
  code_data: { active: 'Running JavaScript', done: 'Ran JavaScript' },
  python_interpreter: { active: 'Running Python', done: 'Ran Python' },
  data_transformer: { active: 'Transforming data', done: 'Transformed data' },
  calculator: { active: 'Calculating', done: 'Calculated' },
  image_gen: { active: 'Generating image', done: 'Generated image' },
  photo_search: { active: 'Finding photo', done: 'Found photo' },
  gmail_workspace: { active: 'Checking Gmail', done: 'Checked Gmail' },
  google_calendar: { active: 'Checking Calendar', done: 'Checked Calendar' },
  google_contacts: { active: 'Checking Contacts', done: 'Checked Contacts' },
  weather: { active: 'Checking weather', done: 'Checked weather' },
  finance: { active: 'Checking quote', done: 'Checked quote' },
  world_clock: { active: 'Checking time', done: 'Checked time' },
  file_search: { active: 'Searching files', done: 'Searched files' },
  file_reader: { active: 'Reading file', done: 'Read file' },
  code_grep: { active: 'Searching code', done: 'Searched code' },
  file_editor: { active: 'Editing file', done: 'Edited file' },
  file_writer: { active: 'Saving file', done: 'Saved file' },
  link_verifier: { active: 'Verifying links', done: 'Verified links' },
  personal_context: { active: 'Updating memory', done: 'Checked memory' },
  decision_matrix: { active: 'Weighing options', done: 'Weighed options' },
  action_planner: { active: 'Planning roadmap', done: 'Planned roadmap' },
  dialectical_analysis: { active: 'Comparing perspectives', done: 'Compared perspectives' },
  automation: { active: 'Managing automation', done: 'Updated automation' },
  plugin_integration: { active: 'Calling integration', done: 'Called integration' },
  computer_use: { active: 'Running action', done: 'Ran action' },
  function_calling: { active: 'Inspecting tools', done: 'Inspected tools' },
};

function formatDuration(startedAt?: number, completedAt?: number): string | null {
  if (typeof startedAt !== 'number' || typeof completedAt !== 'number') return null;
  const ms = Math.max(0, completedAt - startedAt);
  if (ms === 0) return null;
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function buildCompactSummary(traceTools: ToolInvocation[]): string {
  const running = traceTools.filter((t) => t.status === 'running');
  if (running.length > 0) {
    const latest = running[running.length - 1];
    const activeLabel = TOOL_ACTION_LABELS[latest.tool]?.active || 'Working';
    const detail = (latest.queryOrInput || '').trim();
    if (detail) {
      const shortDetail = detail.length > 48 ? `${detail.slice(0, 48)}…` : detail;
      return `${activeLabel} · ${shortDetail}`;
    }
    return running.length > 1 ? `${activeLabel} (${running.length} active)` : activeLabel;
  }

  const distinctDone: string[] = [];
  for (const t of traceTools) {
    const label = TOOL_ACTION_LABELS[t.tool]?.done || 'Ran check';
    if (!distinctDone.includes(label)) {
      distinctDone.push(label);
    }
  }
  if (distinctDone.length <= 2 && traceTools.length <= 3) {
    return distinctDone.join(' · ');
  }
  return `Used ${traceTools.length} checks · ${distinctDone.slice(0, 2).join(', ')}${distinctDone.length > 2 ? '…' : ''}`;
}

interface AgentActivityTraceProps {
  tools?: ToolInvocation[];
  onOpenWorkspaceAuth?: () => void;
  onConfirmWorkspaceAction?: (conf: WorkspacePendingConfirmation) => void;
}

export function AgentActivityTrace({
  tools,
  onOpenWorkspaceAuth,
  onConfirmWorkspaceAction,
}: AgentActivityTraceProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [openToolIds, setOpenToolIds] = useState<Record<string, boolean>>({});

  const traceTools = (tools || []).filter(
    (t) => !HIDDEN_INTERNAL_TOOLS.has(t.tool) && !isPrimaryVisibleTool(t)
  );

  if (traceTools.length === 0) return null;

  const isRunning = traceTools.some((t) => t.status === 'running');
  const hasFailed = traceTools.some((t) => t.status === 'failed');
  const summaryText = buildCompactSummary(traceTools);

  const toggleToolDetail = (key: string) => {
    setOpenToolIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mb-2.5 font-sans">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className="inline-flex items-center gap-1.5 py-0.5 text-left text-[12px] font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 transition-colors cursor-pointer select-none max-w-full"
      >
        {isRunning ? (
          <Loader2 className="h-3.5 w-3.5 text-orange-500 animate-spin shrink-0" />
        ) : hasFailed ? (
          <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
        ) : (
          <Wrench className="h-3 w-3 text-stone-400 dark:text-stone-500 shrink-0" />
        )}
        <span className={`truncate ${isRunning ? 'text-stone-700 dark:text-stone-200' : ''}`}>
          {summaryText}
        </span>
        <ChevronRight
          className={`h-3.5 w-3.5 text-stone-400 transition-transform duration-200 shrink-0 ${
            isExpanded ? 'rotate-90' : ''
          }`}
        />
      </button>

      {isExpanded && (
        <div className="mt-1.5 ml-1.5 pl-3 border-l-2 border-stone-200/90 dark:border-stone-700/80 space-y-1.5">
          {traceTools.map((toolItem, idx) => {
            const key = toolItem.id || `trace-${idx}-${toolItem.tool}`;
            const labels = TOOL_ACTION_LABELS[toolItem.tool] || {
              active: 'Running check',
              done: 'Ran check',
            };
            const verb = toolItem.status === 'running' ? labels.active : labels.done;
            const detail = (
              toolItem.status === 'running'
                ? toolItem.queryOrInput
                : toolItem.summary || toolItem.queryOrInput
            )?.trim();
            const duration =
              toolItem.status !== 'running'
                ? formatDuration(toolItem.startedAt, toolItem.completedAt)
                : null;
            const canInspect = toolItem.status !== 'running';
            const isDetailOpen = Boolean(openToolIds[key]);

            return (
              <div key={key} className="space-y-1.5">
                <button
                  type="button"
                  disabled={!canInspect}
                  onClick={() => canInspect && toggleToolDetail(key)}
                  className={`flex items-start justify-between gap-2 w-full text-left text-[12px] leading-snug ${
                    canInspect
                      ? 'cursor-pointer hover:text-stone-900 dark:hover:text-stone-100'
                      : 'cursor-default'
                  }`}
                >
                  <span className="flex items-start gap-1.5 min-w-0 flex-1">
                    {toolItem.status === 'running' ? (
                      <Loader2 className="h-3.5 w-3.5 text-orange-500 animate-spin shrink-0 mt-0.5" />
                    ) : toolItem.status === 'failed' ? (
                      <AlertCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                    ) : (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <span className="min-w-0 truncate text-stone-600 dark:text-stone-300">
                      <span className="font-medium text-stone-700 dark:text-stone-200">{verb}</span>
                      {detail ? (
                        <span className="text-stone-500 dark:text-stone-400"> · {detail}</span>
                      ) : null}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0 text-[10.5px] text-stone-400 tabular-nums">
                    {duration}
                    {canInspect && (
                      <ChevronRight
                        className={`h-3 w-3 transition-transform duration-150 ${
                          isDetailOpen ? 'rotate-90' : ''
                        }`}
                      />
                    )}
                  </span>
                </button>

                {isDetailOpen && canInspect && (
                  <div className="pl-5">
                    <ToolInvocationCard
                      tool={toolItem}
                      onOpenWorkspaceAuth={onOpenWorkspaceAuth}
                      onConfirmWorkspaceAction={onConfirmWorkspaceAction}
                    />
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
