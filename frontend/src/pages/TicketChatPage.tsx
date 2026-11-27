import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Send, AlertCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { apiRequest, ApiError } from '../lib/api';
import { Message, Ticket } from '../types/api';

export function TicketChatPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isStaff = user?.role === 'support_agent' || user?.role === 'admin';

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadTicket = useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiRequest<{ ticket: Ticket }>(`/tickets/${id}`);
      setTicket(res.ticket);
      setMessages(res.ticket.messages ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load ticket.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!id || !input.trim() || sending) return;

    setSendError(null);
    setSending(true);
    const content = input.trim();

    try {
      await apiRequest(`/tickets/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setInput('');
      await loadTicket();
    } catch (err) {
      setSendError(
        err instanceof ApiError ? err.message : 'Failed to send message. Please try again.',
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <Layout>
      <div className="space-y-4">
        <div>
          <Link
            to={isStaff ? '/staff' : '/dashboard'}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#545260] hover:text-[#13111c]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {isStaff ? 'Support Desk' : 'Overview'}
          </Link>
        </div>

        {loading ? (
          <div className="h-96 rounded-[8px] bg-white border border-[#dcdce0] animate-pulse" />
        ) : error || !ticket ? (
          <div className="rounded-[4px] bg-rose-50 border border-rose-200 p-5 flex items-center gap-3 text-sm text-rose-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error || 'Ticket not found.'}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Thread Column */}
            <div className="lg:col-span-8 bg-white border border-[#dcdce0] rounded-[8px] flex flex-col h-[640px] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#dcdce0] bg-[#fafafb] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-[16px] font-semibold text-[#13111c] truncate">
                    {ticket.subject}
                  </h1>
                  <p className="text-xs text-[#545260] capitalize mt-0.5">
                    {ticket.category.replace('_', ' ')} ·{' '}
                    <span className="font-mono-code text-[11px]">
                      {new Date(ticket.createdAt).toLocaleString()}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={ticket.priority} />
                  <StatusBadge value={ticket.status} />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#f7f7f8]/60">
                {messages.length === 0 ? (
                  <p className="text-sm text-[#545260] text-center py-10">
                    No messages yet. Start the conversation below.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isCustomer = msg.senderType === 'customer';
                    const isAgent = msg.senderType === 'ai_agent';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-2 text-[11px] text-[#545260] mb-1">
                          <span className="font-semibold text-[#13111c]">
                            {isCustomer
                              ? 'Customer'
                              : isAgent
                                ? 'NeedHelp? AI Agent'
                                : 'Support Specialist'}
                          </span>
                          <span className="font-mono-code text-[#7c7a89]">
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <div
                          className={`max-w-[85%] rounded-[8px] px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                            isCustomer
                              ? 'bg-[#853bce] text-white'
                              : isAgent
                                ? 'bg-white border border-[#dcdce0] text-[#13111c]'
                                : 'bg-[#42946e]/10 border border-[#42946e]/30 text-[#13111c]'
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  })
                )}
                {sending && (
                  <div className="text-xs text-[#553f83] font-medium">
                    Support agent is reviewing your request...
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <div className="p-4 border-t border-[#dcdce0] bg-white space-y-2">
                {sendError && (
                  <div className="rounded-[4px] bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{sendError}</span>
                  </div>
                )}
                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      isStaff
                        ? 'Reply as support specialist...'
                        : 'Ask about your order or request a refund (e.g., ORD-1001)...'
                    }
                    className="flex-1 rounded-[4px] bg-white border border-[#dcdce0] px-3.5 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
                    disabled={sending}
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white text-sm font-medium disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </div>

            {/* Context Sidebar */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-[#dcdce0] rounded-[8px] p-5 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#545260]">
                  Order Context
                </h2>
                {ticket.order ? (
                  <div className="text-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code font-medium text-[#553f83]">
                        {ticket.order.id}
                      </span>
                      <StatusBadge value={ticket.order.status} />
                    </div>
                    <p className="font-medium text-[#13111c]">{ticket.order.itemName}</p>
                    <p className="text-xs text-[#545260] capitalize">
                      {ticket.order.category.replace('_', ' ')} · ₹
                      {Number(ticket.order.totalAmount).toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-[#545260]">
                      Delivered:{' '}
                      {ticket.order.deliveryDate
                        ? new Date(ticket.order.deliveryDate).toLocaleDateString()
                        : 'Not yet delivered'}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#545260]">No order linked to this ticket yet.</p>
                )}
              </div>

              <div className="bg-white border border-[#dcdce0] rounded-[8px] p-5 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#545260]">
                  Refund &amp; Escalation Status
                </h2>
                {(!ticket.refunds || ticket.refunds.length === 0) &&
                (!ticket.escalations || ticket.escalations.length === 0) ? (
                  <p className="text-sm text-[#545260]">
                    No refunds or escalations recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {ticket.refunds?.map((refund) => (
                      <div
                        key={refund.id}
                        className="rounded-[4px] bg-[#f7f7f8] border border-[#dcdce0] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-[#13111c]">
                            Refund ₹{Number(refund.amount).toLocaleString('en-IN')}
                          </span>
                          <StatusBadge value={refund.status} />
                        </div>
                        <p className="text-xs text-[#545260] line-clamp-2">{refund.reason}</p>
                      </div>
                    ))}
                    {ticket.escalations?.map((esc) => (
                      <div
                        key={esc.id}
                        className="rounded-[4px] border border-amber-200 bg-amber-50 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-amber-900">Escalation</span>
                          <StatusBadge value={esc.decision} />
                        </div>
                        <p className="text-xs text-amber-800">{esc.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
