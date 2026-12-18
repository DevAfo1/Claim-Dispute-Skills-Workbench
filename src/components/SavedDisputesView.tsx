import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Archive, FolderOpen, LogIn, RefreshCw, Trash2 } from 'lucide-react';
import type { SavedDisputeRecord } from '../lib/disputeStore';
import type { DisputeStatus } from '../lib/validation';

interface SavedDisputesViewProps {
  user: User | null;
  authReady: boolean;
  disputes: SavedDisputeRecord[];
  loading: boolean;
  error: string | null;
  onSignIn: () => void;
  onRefresh: () => void;
  onLoadDispute: (record: SavedDisputeRecord) => void;
  onChangeStatus: (id: string, status: DisputeStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onGoToPipeline: () => void;
}

const STATUS_LABELS: Record<DisputeStatus, string> = {
  draft: 'Draft',
  ready_to_send: 'Ready to send',
  submitted: 'Submitted',
  archived: 'Archived',
};

const STATUS_TEXT_CLASS: Record<DisputeStatus, string> = {
  draft: 'text-slate-700',
  ready_to_send: 'text-teal-700 font-medium',
  submitted: 'text-emerald-700 font-medium',
  archived: 'text-slate-400',
};

export function SavedDisputesView({
  user,
  authReady,
  disputes,
  loading,
  error,
  onSignIn,
  onRefresh,
  onLoadDispute,
  onChangeStatus,
  onDelete,
  onGoToPipeline,
}: SavedDisputesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | DisputeStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return disputes;
    return disputes.filter((d) => d.status === statusFilter);
  }, [disputes, statusFilter]);

  async function handleStatusChange(id: string, next: DisputeStatus) {
    setBusyId(id);
    try {
      await onChangeStatus(id, next);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await onDelete(id);
    } finally {
      setBusyId(null);
    }
  }

  if (!authReady) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
        Checking sign-in status...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 pb-4 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Saved Disputes</h1>
          <p className="text-sm text-slate-600">
            Sign in with Google to save claim disputes, draft appeal letters, and deadlines securely to your private account.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-10 max-w-xl mx-auto text-center space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Sign in to access saved records</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Each saved dispute is isolated to your verified account so you can revisit drafts, mark appeals as submitted, and archive resolved claims across sessions.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Saved Disputes</h1>
          <p className="text-sm text-slate-600">
            Private claim dispute snapshots saved for {user.email}. Archived records are locked against accidental edits.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Filter segmented bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit" role="group" aria-label="Filter saved disputes by status">
        {(['all', 'draft', 'ready_to_send', 'submitted', 'archived'] as const).map((key) => {
          const count =
            key === 'all' ? disputes.length : disputes.filter((d) => d.status === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {key === 'all' ? `All (${count})` : `${STATUS_LABELS[key]} (${count})`}
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading && disputes.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Loading saved disputes...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              {disputes.length === 0 ? 'No saved disputes yet' : 'No disputes match this status filter'}
            </p>
            <p className="text-xs text-slate-500">
              {disputes.length === 0
                ? 'Run an EOB through the Dispute Pipeline and click "Save Dispute" to store it here.'
                : 'Choose another status tab to inspect your saved records.'}
            </p>
            {disputes.length === 0 && (
              <button
                type="button"
                onClick={onGoToPipeline}
                className="px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors cursor-pointer"
              >
                Open Dispute Pipeline
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="px-4 py-2.5 font-medium">Dispute</th>
                  <th className="px-4 py-2.5 font-medium">Codes</th>
                  <th className="px-4 py-2.5 font-medium">State</th>
                  <th className="px-4 py-2.5 font-medium">Deadline</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((record) => {
                  const isArchived = record.status === 'archived';
                  const isBusy = busyId === record.id;
                  return (
                    <tr key={record.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{record.title}</div>
                        <div className="text-slate-500 font-mono">
                          {record.claimId || 'No claim ID'}
                          {record.payerName ? ` · ${record.payerName}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {record.carcCodes.length > 0 ? record.carcCodes.join(', ') : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {record.stateCode}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {record.deadlineDate || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isArchived ? (
                          <span className={STATUS_TEXT_CLASS[record.status]}>
                            {STATUS_LABELS[record.status]}
                          </span>
                        ) : (
                          <select
                            aria-label={`Status for ${record.title}`}
                            value={record.status}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleStatusChange(record.id, e.target.value as DisputeStatus)
                            }
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-teal-700 focus:outline-none"
                          >
                            <option value="draft">Draft</option>
                            <option value="ready_to_send">Ready to send</option>
                            <option value="submitted">Submitted</option>
                            <option value="archived">Archived</option>
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadDispute(record)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50 rounded transition-colors cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            Open
                          </button>
                          {!isArchived && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStatusChange(record.id, 'archived')}
                              aria-label={`Archive ${record.title}`}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(record.id)}
                            aria-label={`Delete ${record.title}`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
