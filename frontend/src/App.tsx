import { useEffect, useState } from 'react';
import { ShieldCheck, MessageSquare, Server } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export default function App() {
  const [health, setHealth] = useState<'checking' | 'ok' | 'unreachable'>('checking');

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => (res.ok ? setHealth('ok') : setHealth('unreachable')))
      .catch(() => setHealth('unreachable'));
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">ShopCare AI</h1>
            <p className="text-sm text-slate-500">E-Commerce Support &amp; Refund Platform</p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
            <Server className="w-4 h-4 text-slate-500" />
            <span>Backend API Status</span>
          </div>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              health === 'ok'
                ? 'bg-emerald-100 text-emerald-700'
                : health === 'checking'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-200 text-slate-700'
            }`}
          >
            {health === 'ok' ? 'Connected' : health === 'checking' ? 'Checking...' : 'Standby'}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <MessageSquare className="w-4 h-4" />
          <span>Sprint 0 scaffold ready. Next: Sprint 1 (Prisma schema &amp; seed data).</span>
        </div>
      </div>
    </div>
  );
}
