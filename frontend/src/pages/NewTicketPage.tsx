import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { apiRequest, ApiError } from '../lib/api';
import { Order, Ticket, TicketPriority } from '../types/api';

export function NewTicketPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '');
  const [category, setCategory] = useState('refund');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ orders: Order[] }>('/orders')
      .then((res) => setOrders(res.orders))
      .catch(() => {
        // Orders dropdown is optional
      });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (subject.trim().length < 3) {
      setError('Subject must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ ticket: Ticket }>('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          category,
          priority,
          subject: subject.trim(),
          description: description.trim(),
          ...(orderId ? { orderId } : {}),
        }),
      });
      navigate(`/tickets/${res.ticket.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto bg-white border border-[#dcdce0] rounded-[8px] p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-[22px] font-semibold text-[#13111c]">New Support Ticket</h1>
          <p className="text-sm text-[#545260] mt-0.5">
            Describe your issue to start a resolution thread with our support agent
          </p>
        </div>

        {error && (
          <div className="rounded-[4px] bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-medium text-[#13111c] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] focus:outline-none focus:border-[#853bce]"
              >
                <option value="refund">Refund / Return</option>
                <option value="damaged_item">Damaged or Defective Item</option>
                <option value="delivery">Delivery Issue</option>
                <option value="general">General Inquiry</option>
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#13111c] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] focus:outline-none focus:border-[#853bce]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#13111c] mb-1">
              Related Order (Optional)
            </label>
            <select
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] focus:outline-none focus:border-[#853bce]"
            >
              <option value="">-- No specific order --</option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.id} — {order.itemName} (₹{Number(order.totalAmount).toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#13111c] mb-1">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Request refund for defective Wireless headphones"
              className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
              required
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#13111c] mb-1">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please describe what happened..."
              className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-[4px] border border-[#dcdce0] text-sm font-medium text-[#545260] hover:text-[#13111c] hover:bg-[#f7f7f8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white text-sm font-medium disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? 'Creating...' : 'Create ticket'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
