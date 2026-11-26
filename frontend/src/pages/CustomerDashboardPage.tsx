import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, AlertCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { StatusBadge } from '../components/StatusBadge';
import { apiRequest, ApiError } from '../lib/api';
import { Order, Refund, Ticket } from '../types/api';

export function CustomerDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<{ orders: Order[] }>('/orders'),
      apiRequest<{ tickets: Ticket[] }>('/tickets'),
      apiRequest<{ refunds: Refund[] }>('/refunds'),
    ])
      .then(([o, t, r]) => {
        setOrders(o.orders);
        setTickets(t.tickets);
        setRefunds(r.refunds);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Failed to load dashboard data.');
      })
      .finally(() => setLoading(false));
  }, []);

  const activeTicketCount = tickets.filter(
    (t) => t.status !== 'closed' && t.status !== 'resolved',
  ).length;

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-semibold leading-[32px] text-[#13111c]">Overview</h1>
            <p className="text-sm text-[#545260]">
              Your orders, open support threads, and refund statuses
            </p>
          </div>
          <Link
            to="/tickets/new"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            New support ticket
          </Link>
        </div>

        {error && (
          <div className="rounded-[4px] bg-rose-50 border border-rose-200 p-4 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="h-24 rounded-[8px] bg-white border border-[#dcdce0] animate-pulse" />
        ) : (
          <>
            {/* Compact Hairline Metric Strip */}
            <div className="bg-white border border-[#dcdce0] rounded-[8px] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#dcdce0]">
              <div className="p-5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#545260]">
                  Orders
                </p>
                <p className="text-2xl font-semibold text-[#13111c] mt-1">{orders.length}</p>
              </div>
              <div className="p-5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#545260]">
                  Open Tickets
                </p>
                <p className="text-2xl font-semibold text-[#13111c] mt-1">{activeTicketCount}</p>
              </div>
              <div className="p-5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#545260]">
                  Refund Requests
                </p>
                <p className="text-2xl font-semibold text-[#13111c] mt-1">{refunds.length}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white border border-[#dcdce0] rounded-[8px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#dcdce0] flex items-center justify-between bg-[#fafafb]">
                  <h2 className="text-sm font-semibold text-[#13111c]">Support Tickets</h2>
                  <Link
                    to="/tickets/new"
                    className="text-xs font-medium text-[#853bce] hover:underline"
                  >
                    + Create
                  </Link>
                </div>
                {tickets.length === 0 ? (
                  <p className="text-sm text-[#545260] py-8 text-center">No support tickets yet.</p>
                ) : (
                  <div className="divide-y divide-[#dcdce0]">
                    {tickets.slice(0, 6).map((ticket) => (
                      <Link
                        key={ticket.id}
                        to={`/tickets/${ticket.id}`}
                        className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#f7f7f8] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#13111c] truncate">
                            {ticket.subject}
                          </p>
                          <p className="text-xs text-[#545260] mt-0.5">
                            {ticket.orderId && (
                              <span className="font-mono-code text-[#553f83] mr-1.5">
                                {ticket.orderId}
                              </span>
                            )}
                            <span className="capitalize">{ticket.category.replace('_', ' ')}</span>
                          </p>
                        </div>
                        <StatusBadge value={ticket.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-[#dcdce0] rounded-[8px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#dcdce0] flex items-center justify-between bg-[#fafafb]">
                  <h2 className="text-sm font-semibold text-[#13111c]">Recent Orders</h2>
                  <Link to="/orders" className="text-xs font-medium text-[#853bce] hover:underline">
                    View all
                  </Link>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#545260] py-8 text-center">No orders found.</p>
                ) : (
                  <div className="divide-y divide-[#dcdce0]">
                    {orders.slice(0, 6).map((order) => (
                      <div
                        key={order.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#13111c] truncate">
                            {order.itemName}
                          </p>
                          <p className="text-xs text-[#545260] mt-0.5">
                            <span className="font-mono-code text-[#553f83]">{order.id}</span> · ₹
                            {Number(order.totalAmount).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge value={order.status} />
                          {order.refunds && order.refunds[0] && (
                            <StatusBadge value={order.refunds[0].status} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
