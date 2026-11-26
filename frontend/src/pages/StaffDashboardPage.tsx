import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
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
            <h1 className="text-[24px] font-semibold leading-[32px] text-[#13111c]">
              Support Desk
            </h1>
            <p className="text-sm text-[#545260]">
              Review customer tickets, inspect order context, and resolve escalated refunds
            </p>
          </div>
          <div className="inline-flex rounded-[4px] bg-white border border-[#dcdce0] p-0.5">
            <button
              onClick={() => setTab('tickets')}
              className={`px-3.5 py-1.5 rounded-[4px] text-[13px] font-medium cursor-pointer transition-colors ${
                tab === 'tickets'
                  ? 'bg-[#853bce] text-white'
                  : 'text-[#545260] hover:text-[#13111c]'
              }`}
            >
              Tickets ({tickets.length})
            </button>
            <button
              onClick={() => setTab('escalations')}
              className={`px-3.5 py-1.5 rounded-[4px] text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                tab === 'escalations'
                  ? 'bg-[#853bce] text-white'
                  : 'text-[#545260] hover:text-[#13111c]'
              }`}
            >
              Escalations
              {pendingEscalationsCount > 0 && (
                <span className="px-1.5 py-0.2 text-[11px] rounded-full bg-rose-600 text-white">
                  {pendingEscalationsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-[4px] bg-rose-50 border border-rose-200 p-4 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'tickets' ? (
          <div className="space-y-4">
            <div className="bg-white border border-[#dcdce0] rounded-[8px] p-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#7c7a89] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search subject, order ID..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-[4px] bg-white border border-[#dcdce0] text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-[4px] bg-white border border-[#dcdce0] px-3 py-1.5 text-sm text-[#13111c]"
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
                className="rounded-[4px] bg-white border border-[#dcdce0] px-3 py-1.5 text-sm text-[#13111c]"
              >
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {loading ? (
              <div className="h-64 rounded-[8px] bg-white border border-[#dcdce0] animate-pulse" />
            ) : tickets.length === 0 ? (
              <div className="bg-white border border-[#dcdce0] rounded-[8px] p-10 text-center text-sm text-[#545260]">
                No tickets match the current filters.
              </div>
            ) : (
              <div className="bg-white border border-[#dcdce0] rounded-[8px] divide-y divide-[#dcdce0]">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-[#f7f7f8]/60"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/tickets/${t.id}`}
                          className="text-sm font-semibold text-[#13111c] hover:text-[#853bce]"
                        >
                          {t.subject}
                        </Link>
                        <StatusBadge value={t.priority} />
                        <StatusBadge value={t.status} />
                      </div>
                      <p className="text-xs text-[#545260]">
                        {t.customer?.name} ({t.customer?.email})
                        {t.orderId && (
                          <>
                            {' '}
                            · <span className="font-mono-code text-[#553f83]">{t.orderId}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={t.status}
                        onChange={(e) => handleTicketStatusUpdate(t.id, e.target.value as TicketStatus)}
                        className="rounded-[4px] bg-white border border-[#dcdce0] px-2.5 py-1 text-xs text-[#13111c]"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="escalated">Escalated</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                      <Link
                        to={`/tickets/${t.id}`}
                        className="px-3 py-1 rounded-[4px] bg-white border border-[#dcdce0] text-[#13111c] text-xs font-medium hover:bg-[#efeff2]"
                      >
                        Open
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-[#dcdce0] rounded-[8px] divide-y divide-[#dcdce0] overflow-hidden self-start">
              {escalations.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#545260]">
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
                    className={`w-full text-left p-4 space-y-1.5 cursor-pointer transition-colors ${
                      selectedEsc?.id === esc.id ? 'bg-[#efeff2]' : 'hover:bg-[#f7f7f8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-[11px] uppercase text-[#553f83] font-medium">
                        {esc.ticket?.orderId || 'Escalation'}
                      </span>
                      <StatusBadge value={esc.decision} />
                    </div>
                    <p className="text-sm font-medium text-[#13111c] line-clamp-2">{esc.summary}</p>
                    <p className="text-xs text-[#545260]">
                      {esc.ticket?.customer?.name} · {esc.ticket?.subject}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div className="lg:col-span-7">
              {selectedEsc ? (
                <div className="bg-white border border-[#dcdce0] rounded-[8px] p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-[#dcdce0] pb-4">
                    <div>
                      <h2 className="text-[18px] font-semibold text-[#13111c]">
                        Escalation Review
                      </h2>
                      <p className="text-xs text-[#545260]">
                        {selectedEsc.ticket?.customer?.name} ({selectedEsc.ticket?.customer?.email})
                      </p>
                    </div>
                    <StatusBadge value={selectedEsc.decision} />
                  </div>

                  <div className="text-sm space-y-2">
                    <p className="font-medium text-[#13111c]">Summary</p>
                    <p className="text-[#545260]">{selectedEsc.summary}</p>
                    {selectedEsc.ticket?.order && (
                      <p className="text-xs text-[#545260]">
                        Order{' '}
                        <span className="font-mono-code text-[#553f83]">
                          {selectedEsc.ticket.order.id}
                        </span>{' '}
                        — {selectedEsc.ticket.order.itemName} (₹
                        {Number(selectedEsc.ticket.order.totalAmount).toLocaleString('en-IN')})
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#13111c] mb-1">
                      Internal Note / Customer Follow-up
                    </label>
                    <textarea
                      rows={3}
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Add review notes or a question for the customer..."
                      className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={submittingReview}
                      onClick={() => handleEscalationDecision('approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#42946e] hover:bg-[#35795a] text-white text-sm font-medium disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Approve refund
                    </button>
                    <button
                      disabled={submittingReview}
                      onClick={() => handleEscalationDecision('rejected')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                    <button
                      disabled={submittingReview}
                      onClick={() => handleEscalationDecision('more_info_requested')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-white border border-[#dcdce0] text-[#13111c] text-sm font-medium hover:bg-[#f7f7f8] disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Request more info
                    </button>
                  </div>

                  {selectedEsc.ticket && (
                    <div className="pt-2">
                      <Link
                        to={`/tickets/${selectedEsc.ticket.id}`}
                        className="text-xs font-medium text-[#853bce] hover:underline"
                      >
                        Open full ticket conversation →
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white border border-[#dcdce0] rounded-[8px] p-10 text-center text-sm text-[#545260]">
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
