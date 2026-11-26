import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, MessageSquare, RefreshCw, PlusCircle, AlertCircle } from 'lucide-react';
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

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Customer Dashboard</h1>
            <p className="text-sm text-slate-500">Overview of your recent orders, support tickets, and refunds</p>
          </div>
          <Link
            to="/tickets/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <PlusCircle className="w-4 h-4" />
            Raise Support Ticket
          </Link>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Total Orders</p>
                  <p className="text-2xl font-semibold text-slate-900">{orders.length}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Active Tickets</p>
                  <p className="text-2xl font-semibold text-slate-900">
                    {tickets.filter((t) => t.status !== 'closed' && t.status !== 'resolved').length}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Refund Requests</p>
                  <p className="text-2xl font-semibold text-slate-900">{refunds.length}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-slate-900">Recent Tickets</h2>
                  <Link to="/tickets/new" className="text-xs font-medium text-indigo-600 hover:underline">
                    + New Ticket
                  </Link>
                </div>
                {tickets.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">No support tickets yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {tickets.slice(0, 5).map((ticket) => (
                      <Link
                        key={ticket.id}
                        to={`/tickets/${ticket.id}`}
                        className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{ticket.subject}</p>
                          <p className="text-xs text-slate-500">
                            {ticket.orderId ? `Order ${ticket.orderId} · ` : ''}
                            {ticket.category}
                          </p>
                        </div>
                        <StatusBadge value={ticket.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-slate-900">Recent Orders &amp; Refunds</h2>
                  <Link to="/orders" className="text-xs font-medium text-indigo-600 hover:underline">
                    View all
                  </Link>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">No orders found.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {orders.slice(0, 5).map((order) => (
                      <div key={order.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{order.itemName}</p>
                          <p className="text-xs text-slate-500">
                            {order.id} · ₹{Number(order.totalAmount).toLocaleString('en-IN')}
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
