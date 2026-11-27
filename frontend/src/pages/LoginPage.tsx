import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ShoppingCartIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'customer' ? '/dashboard' : '/staff');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#13111c] flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full space-y-6">
        <Link to="/" className="inline-flex items-center gap-2">
          {/* <span className="w-2.5 h-2.5 rounded-[2px] bg-[#853bce]" /> */}
          <ShoppingCartIcon className="w-4.5 h-4.5 rounded-[2px] text-[#853bce]" />
          <span className="font-semibold text-[15px] text-[#13111c] tracking-tight">NeedHelp?</span>
        </Link>

        <div className="bg-white border border-[#dcdce0] rounded-[8px] p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-[20px] font-semibold text-[#13111c]">Sign in</h1>
            <p className="text-sm text-[#545260] mt-0.5">Access your orders, tickets, and refunds</p>
          </div>

          {error && (
            <div className="rounded-[4px] bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-sm text-rose-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-[#13111c] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="shouryavi@example.com"
                className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
                required
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#13111c] mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white py-2 text-sm font-medium disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="rounded-[4px] bg-[#f7f7f8] border border-[#dcdce0] p-3 text-xs text-[#545260] space-y-1">
            <p className="font-medium text-[#13111c]">Seeded accounts</p>
            <p>
              Customer:{' '}
              <code className="font-mono-code text-[#553f83]">shouryavi@example.com</code> /{' '}
              <code className="font-mono-code text-[#13111c]">Customer@123</code>
            </p>
            <p>
              Support Agent:{' '}
              <code className="font-mono-code text-[#553f83]">agent@shopcare.com</code> /{' '}
              <code className="font-mono-code text-[#13111c]">Agent@123</code>
            </p>
          </div>
        </div>

        <p className="text-center text-sm text-[#545260]">
          New customer?{' '}
          <Link to="/register" className="text-[#853bce] font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
