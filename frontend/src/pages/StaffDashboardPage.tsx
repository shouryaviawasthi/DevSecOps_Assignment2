import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  AlertTriangle,
  CheckCircle,
  XCircle,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { StatusBadge } from '../components/StatusBadge';
import { apiRequest, ApiError } from '../lib/api';
import { Escalation, EscalationDecision, Ticket, TicketPriority, TicketStatus } from '../types/api';

export function StaffDashboardPage() {
  const [tab, setTab] = useState<'tickets' | 'escalations'>('tickets');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [selectedEsc, setSelectedEsc] = useState<Escalation | null>(null);
  const [internalNote, setInternalNote] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      const qs = params.toString() ? `?${params.toString()}` : '';

      const [tRes, eRes] = await Promise.all([
        apiRequest<{ tickets: Ticket[] }>(`/tickets${qs}`),
        apiRequest<{ escalations: Escalation[] }>('/escalations'),
      ]);
      setTickets(tRes.tickets);
      setEscalations(eRes.escalations);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load support dashboard.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleTicketStatusUpdate(ticketId: string, status: TicketStatus) {
    try {
      await apiRequest(`/tickets/${ticketId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update ticket status.');
    }
  }

  async function handleEscalationDecision(decision: EscalationDecision) {
    if (!selectedEsc) return;
    setSubmittingReview(true);
    try {
      await apiRequest(`/escalations/${selectedEsc.id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          ...(internalNote.trim() ? { internalNote: internalNote.trim() } : {}),
        }),
      });
      setSelectedEsc(null);
      setInternalNote('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit escalation decision.');
    } finally {
      setSubmittingReview(false);
    }
  }

  const pendingEscalationsCount = escalations.filter((e) => e.decision === 'pending').length;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Internal Support Dashboard</h1>
            <p className="text-sm text-slate-500">
              Review customer tickets, inspect order context, and resolve escalated refunds
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
            <button
              onClick={() => setTab('tickets')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                tab === 'tickets' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tickets ({tickets.length})
            </button>
            <button
              onClick={() => setTab('escalations')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium cursor-pointer inline-flex items-center gap-1.5 ${
                tab === 'escalations'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Escalations
              {pendingEscalationsCount > 0 && (
                <span className="px-1.5 py-0.5 text-xs rounded-full bg-rose-500 text-white">
                  {pendingEscalationsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'tickets' ? (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search subject, order ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="escalated">Escalated</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as TicketPriority | '')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {loading ? (
              <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ) : tickets.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                No tickets match the current filters.
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/tickets/${t.id}`}
                          className="text-sm font-semibold text-indigo-700 hover:underline"
                        >
                          {t.subject}
                        </Link>
                        <StatusBadge value={t.priority} />
                        <StatusBadge value={t.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        Customer: {t.customer?.name} ({t.customer?.email})
                        {t.orderId ? ` · Order ${t.orderId}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={t.status}
                        onChange={(e) => handleTicketStatusUpdate(t.id, e.target.value as TicketStatus)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="escalated">Escalated</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                      <Link
                        to={`/tickets/${t.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Inspect
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              {escalations.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                  No escalations found.
                </div>
              ) : (
                escalations.map((esc) => (
                  <button
                    key={esc.id}
                    onClick={() => {
                      setSelectedEsc(esc);
                      setInternalNote(esc.internalNote || '');
                    }}
                    className={`w-full text-left rounded-xl border p-4 space-y-2 cursor-pointer transition-colors ${
                      selectedEsc?.id === esc.id
                        ? 'bg-indigo-50/70 border-indigo-300'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Escalation
                      </span>
                      <StatusBadge value={esc.decision} />
                    </div>
                    <p className="text-sm font-medium text-slate-900">{esc.summary}</p>
                    <p className="text-xs text-slate-500">
                      Ticket: {esc.ticket?.subject} · Customer: {esc.ticket?.customer?.name}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div>
              {selectedEsc ? (
                <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">Escalation Review</h2>
                      <p className="text-xs text-slate-500">
                        {selectedEsc.ticket?.customer?.name} ({selectedEsc.ticket?.customer?.email})
                      </p>
                    </div>
                    <StatusBadge value={selectedEsc.decision} />
                  </div>

                  <div className="text-sm text-slate-700 space-y-2">
                    <p className="font-medium text-slate-900">Summary</p>
                    <p>{selectedEsc.summary}</p>
                    {selectedEsc.ticket?.order && (
                      <p className="text-xs text-slate-500">
                        Order {selectedEsc.ticket.order.id} — {selectedEsc.ticket.order.itemName} (₹
                        {Number(selectedEsc.ticket.order.totalAmount).toLocaleString('en-IN')})
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Internal Note / Customer Follow-up
                    </label>
                    <textarea
                      rows={3}
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Add review notes or a question for the customer..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={submittingReview}
                      onClick={() => handleEscalationDecision('approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Approve Refund
                    </button>
                    <button
                      disabled={submittingReview}
                      onClick={() => handleEscalationDecision('rejected')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                    <button
                      disabled={submittingReview}
                      onClick={() => handleEscalationDecision('more_info_requested')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      Request More Info
                    </button>
                  </div>

                  {selectedEsc.ticket && (
                    <div className="pt-2">
                      <Link
                        to={`/tickets/${selectedEsc.ticket.id}`}
                        className="text-xs font-medium text-indigo-600 hover:underline"
                      >
                        Open full ticket conversation →
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                  Select an escalation on the left to review and take action.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
