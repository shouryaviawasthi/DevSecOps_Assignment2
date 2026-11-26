import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, AlertCircle, Calendar, Tag } from 'lucide-react';
import { Layout } from '../components/Layout';
import { StatusBadge } from '../components/StatusBadge';
import { apiRequest, ApiError } from '../lib/api';
import { Order } from '../types/api';

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ orders: Order[] }>('/orders')
      .then((res) => {
        setOrders(res.orders);
        if (res.orders.length > 0) setSelectedOrder(res.orders[0]);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Failed to load orders.');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">My Orders &amp; Refund Progress</h1>
          <p className="text-sm text-slate-500">Inspect delivery dates, order totals, and refund statuses</p>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            You do not have any orders yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-3">
              {orders.map((order) => {
                const active = selectedOrder?.id === order.id;
                return (
                  <button
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-50/70 border-indigo-300'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-indigo-700">{order.id}</span>
                      <StatusBadge value={order.status} />
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate">{order.itemName}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-2">
              {selectedOrder && (
                <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
                        <Package className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-lg font-semibold text-slate-900">{selectedOrder.itemName}</h2>
                        <p className="text-sm text-slate-500">Order ID: {selectedOrder.id}</p>
                      </div>
                    </div>
                    <StatusBadge value={selectedOrder.status} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" /> Category
                      </p>
                      <p className="font-medium text-slate-900 capitalize mt-1">
                        {selectedOrder.category.replace('_', ' ')}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Order Total</p>
                      <p className="font-medium text-slate-900 mt-1">
                        ₹{Number(selectedOrder.totalAmount).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Delivery Date
                      </p>
                      <p className="font-medium text-slate-900 mt-1">
                        {selectedOrder.deliveryDate
                          ? new Date(selectedOrder.deliveryDate).toLocaleDateString()
                          : 'Not yet delivered'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">Refund Progress</h3>
                    {!selectedOrder.refunds || selectedOrder.refunds.length === 0 ? (
                      <p className="text-sm text-slate-500">No refunds requested for this order.</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedOrder.refunds.map((refund) => (
                          <div
                            key={refund.id}
                            className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                ₹{Number(refund.amount).toLocaleString('en-IN')}
                              </p>
                              <p className="text-xs text-slate-500">
                                Requested {new Date(refund.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <StatusBadge value={refund.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <Link
                      to={`/tickets/new?orderId=${encodeURIComponent(selectedOrder.id)}`}
                      className="inline-flex items-center px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
                    >
                      Get Help / Request Refund for {selectedOrder.id}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
