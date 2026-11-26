import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Send,
  User as UserIcon,
  Headphones,
  AlertCircle,
  Package,
  RefreshCw,
} from 'lucide-react';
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
        err instanceof ApiError
          ? err.message
          : 'Failed to send message. Please try again.',
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <Layout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Link
            to={isStaff ? '/staff' : '/dashboard'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {isStaff ? 'Support Desk' : 'Dashboard'}
          </Link>
        </div>

        {loading ? (
          <div className="h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : error || !ticket ? (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-6 flex items-center gap-3 text-sm text-rose-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error || 'Ticket not found.'}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chat Column */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 flex flex-col h-[640px]">
              <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-lg font-semibold text-slate-900 truncate">{ticket.subject}</h1>
                  <p className="text-xs text-slate-500 capitalize">
                    Category: {ticket.category.replace('_', ' ')} · Created{' '}
                    {new Date(ticket.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={ticket.priority} />
                  <StatusBadge value={ticket.status} />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50">
                {messages.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-10">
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
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                          {isCustomer ? (
                            <UserIcon className="w-3.5 h-3.5" />
                          ) : isAgent ? (
                            <Bot className="w-3.5 h-3.5 text-indigo-600" />
                          ) : (
                            <Headphones className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          <span className="font-medium">
                            {isCustomer
                              ? 'Customer'
                              : isAgent
                                ? 'ShopCare AI Agent'
                                : 'Support Specialist'}
                          </span>
                          <span>·</span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                            isCustomer
                              ? 'bg-indigo-600 text-white rounded-br-sm'
                              : isAgent
                                ? 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-2xs'
                                : 'bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-bl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  })
                )}
                {sending && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Bot className="w-4 h-4 text-indigo-600 animate-pulse" />
                    <span>AI support agent is reviewing your request...</span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <div className="p-4 border-t border-slate-200 bg-white rounded-b-2xl space-y-2">
                {sendError && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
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
                    className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    disabled={sending}
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </form>
              </div>
            </div>

            {/* Context Sidebar */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Package className="w-4 h-4 text-slate-500" />
                  Order Context
                </h2>
                {ticket.order ? (
                  <div className="text-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-indigo-700">{ticket.order.id}</span>
                      <StatusBadge value={ticket.order.status} />
                    </div>
                    <p className="text-slate-800">{ticket.order.itemName}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      Category: {ticket.order.category.replace('_', ' ')} · Total: ₹
                      {Number(ticket.order.totalAmount).toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-slate-500">
                      Delivered:{' '}
                      {ticket.order.deliveryDate
                        ? new Date(ticket.order.deliveryDate).toLocaleDateString()
                        : 'Not yet delivered'}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No order linked to this ticket yet.</p>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-slate-500" />
                  Refund &amp; Escalation Status
                </h2>
                {(!ticket.refunds || ticket.refunds.length === 0) &&
                (!ticket.escalations || ticket.escalations.length === 0) ? (
                  <p className="text-sm text-slate-500">No refunds or escalations recorded yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {ticket.refunds?.map((refund) => (
                      <div key={refund.id} className="rounded-lg border border-slate-200 p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-slate-900">
                            Refund ₹{Number(refund.amount).toLocaleString('en-IN')}
                          </span>
                          <StatusBadge value={refund.status} />
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2">{refund.reason}</p>
                      </div>
                    ))}
                    {ticket.escalations?.map((esc) => (
                      <div key={esc.id} className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-1">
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
