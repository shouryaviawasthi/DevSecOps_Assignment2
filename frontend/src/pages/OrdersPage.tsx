import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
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
          <h1 className="text-[24px] font-semibold leading-[32px] text-[#13111c]">Orders</h1>
          <p className="text-sm text-[#545260]">
            Inspect delivery dates, totals, and refund progress
          </p>
        </div>

        {error && (
          <div className="rounded-[4px] bg-rose-50 border border-rose-200 p-4 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="h-64 rounded-[8px] bg-white border border-[#dcdce0] animate-pulse" />
        ) : orders.length === 0 ? (
          <div className="bg-white border border-[#dcdce0] rounded-[8px] p-10 text-center text-[#545260] text-sm">
            You do not have any orders yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white border border-[#dcdce0] rounded-[8px] divide-y divide-[#dcdce0] overflow-hidden self-start">
              {orders.map((order) => {
                const active = selectedOrder?.id === order.id;
                return (
                  <button
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      active ? 'bg-[#efeff2]' : 'hover:bg-[#f7f7f8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono-code text-xs font-medium text-[#553f83]">
                        {order.id}
                      </span>
                      <StatusBadge value={order.status} />
                    </div>
                    <p className="text-sm font-medium text-[#13111c] truncate">{order.itemName}</p>
                    <p className="text-xs text-[#545260] mt-0.5">
                      ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8">
              {selectedOrder && (
                <div className="bg-white border border-[#dcdce0] rounded-[8px] p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#dcdce0] pb-4">
                    <div>
                      <p className="font-mono-code text-xs text-[#553f83]">{selectedOrder.id}</p>
                      <h2 className="text-[18px] font-semibold text-[#13111c] mt-0.5">
                        {selectedOrder.itemName}
                      </h2>
                    </div>
                    <StatusBadge value={selectedOrder.status} />
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm border-b border-[#dcdce0] pb-5">
                    <div>
                      <dt className="text-xs text-[#545260]">Category</dt>
                      <dd className="font-medium text-[#13111c] capitalize mt-1">
                        {selectedOrder.category.replace('_', ' ')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#545260]">Order Total</dt>
                      <dd className="font-medium text-[#13111c] mt-1">
                        ₹{Number(selectedOrder.totalAmount).toLocaleString('en-IN')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#545260]">Delivery Date</dt>
                      <dd className="font-medium text-[#13111c] mt-1">
                        {selectedOrder.deliveryDate
                          ? new Date(selectedOrder.deliveryDate).toLocaleDateString()
                          : 'Not yet delivered'}
                      </dd>
                    </div>
                  </dl>

                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#545260]">
                      Refund Progress
                    </h3>
                    {!selectedOrder.refunds || selectedOrder.refunds.length === 0 ? (
                      <p className="text-sm text-[#545260]">
                        No refunds requested for this order.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#dcdce0] border border-[#dcdce0] rounded-[6px]">
                        {selectedOrder.refunds.map((refund) => (
                          <div
                            key={refund.id}
                            className="p-3.5 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#13111c]">
                                ₹{Number(refund.amount).toLocaleString('en-IN')}
                              </p>
                              <p className="text-xs text-[#545260]">
                                Requested {new Date(refund.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <StatusBadge value={refund.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <Link
                      to={`/tickets/new?orderId=${encodeURIComponent(selectedOrder.id)}`}
                      className="inline-flex items-center px-4 py-2 rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white text-sm font-medium transition-colors"
                    >
                      Request support for {selectedOrder.id}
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
