import React, { useState } from 'react';
import {
  X,
  Mail,
  Calendar,
  UserPlus,
  CheckSquare,
  Video,
  ShieldAlert,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { WorkspacePendingConfirmation } from '../types';
import { connectGoogleWorkspace } from '../firebase';
import {
  sendGmailMessageConfirmed,
  createCalendarEventConfirmed,
  deleteCalendarEventConfirmed,
  createGoogleContactConfirmed,
  createGoogleTaskConfirmed,
  updateGoogleTaskStatusConfirmed,
  deleteGoogleTaskConfirmed,
  createGoogleMeetSpaceConfirmed,
} from '../utils/workspaceApi';
import { GoogleSignInButton } from './GoogleSignInButton';

interface WorkspaceConfirmModalProps {
  confirmation: WorkspacePendingConfirmation | null;
  workspaceToken: string | null;
  onClose: () => void;
  onExecuted: (confirmationId: string, status: 'confirmed' | 'cancelled' | 'failed', note: string) => void;
}

export const WorkspaceConfirmModal: React.FC<WorkspaceConfirmModalProps> = ({
  confirmation,
  workspaceToken,
  onClose,
  onExecuted,
}) => {
  const [isExecuting, setIsExecuting] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!confirmation) return null;

  const serviceBadge =
    confirmation.service === 'gmail'
      ? { label: 'Gmail', icon: <Mail className="w-4 h-4 text-rose-600" />, bg: 'bg-rose-50 border-rose-200 text-rose-800' }
      : confirmation.service === 'calendar'
        ? { label: 'Google Calendar', icon: <Calendar className="w-4 h-4 text-sky-600" />, bg: 'bg-sky-50 border-sky-200 text-sky-800' }
        : confirmation.service === 'tasks'
          ? { label: 'Google Tasks', icon: <CheckSquare className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50 border-amber-200 text-amber-800' }
          : confirmation.service === 'meet'
            ? { label: 'Google Meet', icon: <Video className="w-4 h-4 text-teal-600" />, bg: 'bg-teal-50 border-teal-200 text-teal-800' }
            : { label: 'Google Contacts', icon: <UserPlus className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50 border-emerald-200 text-emerald-800' };

  const handleConnectGoogle = async () => {
    setIsConnecting(true);
    setErrorMsg(null);
    try {
      await connectGoogleWorkspace();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Google Workspace sign-in was cancelled or blocked.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleConfirm = async () => {
    if (!workspaceToken) {
      setErrorMsg('Please sign in with Google first to authorize this action.');
      return;
    }
    setIsExecuting(true);
    setErrorMsg(null);
    try {
      const p = confirmation.payload || {};
      if (confirmation.service === 'gmail' && confirmation.action === 'send_email') {
        if (!p.to?.trim()) throw new Error('Recipient email address is required.');
        const res = await sendGmailMessageConfirmed(workspaceToken, {
          to: String(p.to),
          subject: String(p.subject || '(No subject)'),
          body: String(p.body || ''),
        });
        onExecuted(confirmation.confirmationId, 'confirmed', `Email sent cleanly to ${p.to} (ID: ${res.id}).`);
        onClose();
      } else if (confirmation.service === 'calendar' && confirmation.action === 'create_event') {
        const created = await createCalendarEventConfirmed(workspaceToken, {
          summary: String(p.summary || 'Inans Event'),
          startIso: String(p.startIso || new Date(Date.now() + 3600_000).toISOString()),
          endIso: p.endIso ? String(p.endIso) : undefined,
          location: p.location ? String(p.location) : undefined,
          description: p.description ? String(p.description) : undefined,
        });
        onExecuted(confirmation.confirmationId, 'confirmed', `Calendar event "${created.summary}" created.`);
        onClose();
      } else if (confirmation.service === 'calendar' && confirmation.action === 'delete_event') {
        if (!p.eventId) throw new Error('Missing Calendar eventId.');
        await deleteCalendarEventConfirmed(workspaceToken, String(p.eventId));
        onExecuted(confirmation.confirmationId, 'confirmed', `Calendar event deleted.`);
        onClose();
      } else if (confirmation.service === 'contacts' && confirmation.action === 'create_contact') {
        if (!p.givenName?.trim()) throw new Error('Contact first name is required.');
        const created = await createGoogleContactConfirmed(workspaceToken, {
          givenName: String(p.givenName),
          familyName: p.familyName ? String(p.familyName) : undefined,
          email: p.email ? String(p.email) : undefined,
          phone: p.phone ? String(p.phone) : undefined,
          organization: p.organization ? String(p.organization) : undefined,
        });
        onExecuted(confirmation.confirmationId, 'confirmed', `Added "${created.name}" to Google Contacts.`);
        onClose();
      } else if (confirmation.service === 'tasks' && confirmation.action === 'create_task') {
        if (!p.title?.trim()) throw new Error('Task title is required.');
        const created = await createGoogleTaskConfirmed(workspaceToken, {
          taskListId: p.taskListId ? String(p.taskListId) : '@default',
          title: String(p.title),
          notes: p.notes ? String(p.notes) : undefined,
          dueIso: p.dueIso ? String(p.dueIso) : undefined,
        });
        onExecuted(confirmation.confirmationId, 'confirmed', `Task "${created.title}" added to Google Tasks.`);
        onClose();
      } else if (confirmation.service === 'tasks' && confirmation.action === 'update_task_status') {
        if (!p.taskId) throw new Error('Missing Task ID.');
        const nextStatus: 'needsAction' | 'completed' =
          p.status === 'completed' ? 'completed' : 'needsAction';
        const updated = await updateGoogleTaskStatusConfirmed(workspaceToken, {
          taskListId: p.taskListId ? String(p.taskListId) : '@default',
          taskId: String(p.taskId),
          status: nextStatus,
        });
        onExecuted(
          confirmation.confirmationId,
          'confirmed',
          `Task "${updated.title || p.title || 'Task'}" marked as ${nextStatus === 'completed' ? 'completed' : 'active'}.`
        );
        onClose();
      } else if (confirmation.service === 'tasks' && confirmation.action === 'delete_task') {
        if (!p.taskId) throw new Error('Missing Task ID.');
        await deleteGoogleTaskConfirmed(workspaceToken, {
          taskListId: p.taskListId ? String(p.taskListId) : '@default',
          taskId: String(p.taskId),
        });
        onExecuted(confirmation.confirmationId, 'confirmed', 'Task deleted from Google Tasks.');
        onClose();
      } else if (confirmation.service === 'meet' && confirmation.action === 'create_meet_space') {
        const accessType =
          p.accessType === 'OPEN' || p.accessType === 'TRUSTED' || p.accessType === 'RESTRICTED'
            ? p.accessType
            : undefined;
        const created = await createGoogleMeetSpaceConfirmed(workspaceToken, { accessType });
        onExecuted(
          confirmation.confirmationId,
          'confirmed',
          created.meetingUri
            ? `Google Meet created: ${created.meetingUri} (Code: ${created.meetingCode || 'ready'})`
            : 'Google Meet space created.'
        );
        onClose();
      } else {
        throw new Error(`Unsupported Workspace confirmation action: ${confirmation.action}`);
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to execute Google Workspace action.';
      setErrorMsg(msg);
      if (err?.status === 401 || err?.status === 403) {
        setErrorMsg('Google authorization expired or lacks permission. Please sign in with Google again.');
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const handleCancel = () => {
    onExecuted(confirmation.confirmationId, 'cancelled', 'Action cancelled by user — nothing was modified.');
    onClose();
  };

  const p = confirmation.payload || {};

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden text-stone-800 font-sans">
        <div className="px-4 py-3.5 bg-stone-50 border-b border-stone-200/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${serviceBadge.bg}`}>
              {serviceBadge.icon}
              <span>{serviceBadge.label}</span>
            </span>
            <h3 className="text-sm font-bold text-stone-900 truncate">Confirm Action</h3>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 cursor-pointer"
            aria-label="Cancel and close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-xs">{confirmation.title}</p>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                {confirmation.description || 'Inans never sends email, creates events, or changes contacts without your explicit approval.'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3 space-y-1.5 text-[11px]">
            {confirmation.service === 'gmail' && (
              <>
                <div><span className="font-semibold text-stone-500">To:</span> <span className="font-mono text-stone-900">{p.to || '—'}</span></div>
                <div><span className="font-semibold text-stone-500">Subject:</span> <span className="font-semibold text-stone-900">{p.subject || '(No subject)'}</span></div>
                <div className="pt-1 border-t border-stone-200/80">
                  <span className="font-semibold text-stone-500 block mb-1">Message Body:</span>
                  <p className="whitespace-pre-wrap text-stone-800 bg-white rounded-lg p-2 border border-stone-200/70 max-h-40 overflow-y-auto">
                    {p.body || '(Empty message)'}
                  </p>
                </div>
              </>
            )}

            {confirmation.service === 'calendar' && confirmation.action === 'create_event' && (
              <>
                <div><span className="font-semibold text-stone-500">Event:</span> <span className="font-semibold text-stone-900">{p.summary}</span></div>
                <div><span className="font-semibold text-stone-500">Starts:</span> <span className="font-mono text-stone-800">{p.startIso}</span></div>
                <div><span className="font-semibold text-stone-500">Ends:</span> <span className="font-mono text-stone-800">{p.endIso}</span></div>
                {p.location && <div><span className="font-semibold text-stone-500">Location:</span> <span>{p.location}</span></div>}
                {p.description && <p className="text-stone-600 pt-1">{p.description}</p>}
              </>
            )}

            {confirmation.service === 'calendar' && confirmation.action === 'delete_event' && (
              <div><span className="font-semibold text-stone-500">Delete Event ID:</span> <span className="font-mono text-rose-700">{p.eventId}</span></div>
            )}

            {confirmation.service === 'contacts' && (
              <>
                <div><span className="font-semibold text-stone-500">Name:</span> <span className="font-semibold text-stone-900">{[p.givenName, p.familyName].filter(Boolean).join(' ')}</span></div>
                {p.email && <div><span className="font-semibold text-stone-500">Email:</span> <span className="font-mono">{p.email}</span></div>}
                {p.phone && <div><span className="font-semibold text-stone-500">Phone:</span> <span className="font-mono">{p.phone}</span></div>}
                {p.organization && <div><span className="font-semibold text-stone-500">Organization:</span> <span>{p.organization}</span></div>}
              </>
            )}

            {confirmation.service === 'tasks' && (
              <>
                <div><span className="font-semibold text-stone-500">Task:</span> <span className="font-semibold text-stone-900">{p.title || p.taskId}</span></div>
                {p.notes && <div><span className="font-semibold text-stone-500">Notes:</span> <span>{p.notes}</span></div>}
                {p.dueIso && <div><span className="font-semibold text-stone-500">Due:</span> <span className="font-mono">{p.dueIso}</span></div>}
                {confirmation.action === 'update_task_status' && (
                  <div><span className="font-semibold text-stone-500">New Status:</span> <span className="font-semibold">{p.status === 'completed' ? 'Completed' : 'Active'}</span></div>
                )}
                {confirmation.action === 'delete_task' && (
                  <div><span className="font-semibold text-rose-700">This task will be permanently deleted.</span></div>
                )}
              </>
            )}

            {confirmation.service === 'meet' && (
              <>
                <div><span className="font-semibold text-stone-500">Action:</span> <span className="font-semibold text-stone-900">Create a new Google Meet link</span></div>
                <div><span className="font-semibold text-stone-500">Access:</span> <span className="font-mono text-stone-800">{p.accessType || 'Google Account Default'}</span></div>
              </>
            )}
          </div>

          {!workspaceToken && (
            <div className="p-3 rounded-xl border border-stone-200 bg-white flex flex-col items-center gap-2 text-center">
              <p className="text-[11px] text-stone-600">
                Sign in with Google to authorize temporary in-memory access to {serviceBadge.label}.
              </p>
              <GoogleSignInButton
                onClick={handleConnectGoogle}
                disabled={isConnecting}
                label={isConnecting ? 'Connecting Google...' : 'Sign in with Google'}
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-stone-50 border-t border-stone-200/80 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isExecuting}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isExecuting || !workspaceToken}
            className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            {isExecuting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>{isExecuting ? 'Executing...' : 'Confirm & Execute'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
