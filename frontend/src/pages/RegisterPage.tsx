import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ShoppingCartIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to register.');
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
            <h1 className="text-[20px] font-semibold text-[#13111c]">Create customer account</h1>
            <p className="text-sm text-[#545260] mt-0.5">Track orders, tickets, and refunds</p>
          </div>

          {error && (
            <div className="rounded-[4px] bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-sm text-rose-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-[#13111c] mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Shouryavi Awasthi"
                className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
                required
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#13111c] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
                placeholder="Minimum 8 characters"
                className="w-full rounded-[4px] bg-white border border-[#dcdce0] px-3 py-2 text-sm text-[#13111c] placeholder-[#a1a0ab] focus:outline-none focus:border-[#853bce]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white py-2 text-sm font-medium disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-[#545260]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#853bce] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
