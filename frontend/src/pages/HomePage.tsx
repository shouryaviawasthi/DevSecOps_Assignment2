import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingCartIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const POLICY_ROWS = [
  { category: 'electronics', window: '7 days', autoLimit: '≤ ₹5,000', escalation: '> ₹5,000' },
  { category: 'apparel', window: '14 days', autoLimit: '≤ ₹5,000', escalation: '> ₹5,000' },
  { category: 'home_kitchen', window: '14 days', autoLimit: '≤ ₹5,000', escalation: '> ₹5,000' },
  { category: 'personal_care', window: '7 days', autoLimit: '≤ ₹5,000', escalation: '> ₹5,000' },
];

export function HomePage() {
  const { user } = useAuth();
  const dashboardPath = user ? (user.role === 'customer' ? '/dashboard' : '/staff') : '/login';

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#13111c] flex flex-col">
      <header className="bg-white border-b border-[#dcdce0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            {/* <span className="w-2.5 h-2.5 rounded-[2px] bg-[#853bce]" /> */}
            <ShoppingCartIcon className="w-4.5 h-4.5 rounded-[2px] text-[#853bce]" />
            <span className="font-semibold text-[15px] text-[#13111c] tracking-tight">
              NeedHelp?
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white text-[13px] font-medium transition-colors"
              >
                Open {user.role === 'customer' ? 'Portal' : 'Support Desk'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-[4px] text-[13px] font-medium text-[#545260] hover:text-[#13111c]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white text-[13px] font-medium transition-colors"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
        {/* Asymmetric Editorial Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <p className="font-mono-code text-[12px] uppercase tracking-wider text-[#553f83]">
              Customer Resolution &amp; Refunds
            </p>
            <h1 className="font-serif-hero text-4xl sm:text-[52px] font-normal leading-[1.08] text-[#13111c]">
              Order support backed by{' '}
              <span className="underline decoration-[#853bce] decoration-2 underline-offset-8">
                verifiable
              </span>{' '}
              policy.
            </h1>
            <p className="text-[16px] leading-[26px] text-[#545260] max-w-xl">
              Check order eligibility, resolve returns in a single conversation, and route
              high-value refunds to support specialists with full auditability.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={user ? dashboardPath : '/login'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[4px] bg-[#853bce] hover:bg-[#553f83] text-white text-sm font-medium transition-colors"
              >
                {user ? 'Go to Workspace' : 'Sign in to Portal'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  to="/register"
                  className="inline-flex items-center px-5 py-2.5 rounded-[4px] bg-white border border-[#dcdce0] text-[#13111c] text-sm font-medium hover:bg-[#efeff2] transition-colors"
                >
                  Register as customer
                </Link>
              )}
            </div>
          </div>

          {/* Policy Ledger Table (Concrete Product Artifact instead of generic cards) */}
          <div className="lg:col-span-5 bg-white border border-[#dcdce0] rounded-[8px] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#dcdce0] bg-[#fafafb] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#13111c]">Return Policy Matrix</span>
              <span className="font-mono-code text-[11px] text-[#545260]">
                policies/return_policy.md
              </span>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#dcdce0] text-[11px] uppercase tracking-wider text-[#545260]">
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-3 font-medium">Window</th>
                  <th className="py-2.5 px-4 font-medium text-right">Human Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dcdce0] text-[13px]">
                {POLICY_ROWS.map((row) => (
                  <tr key={row.category} className="hover:bg-[#f7f7f8]">
                    <td className="py-2.5 px-4 font-mono-code text-[12px] text-[#13111c]">
                      {row.category}
                    </td>
                    <td className="py-2.5 px-3 text-[#42946e] font-medium">{row.window}</td>
                    <td className="py-2.5 px-4 text-right font-mono-code text-[12px] text-[#545260]">
                      {row.escalation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-4 py-2.5 bg-[#fafafb] border-t border-[#dcdce0] text-[12px] text-[#545260]">
              Auto-refunds up to <span className="font-mono-code text-[#13111c]">₹5,000</span> are
              processed server-side after ownership &amp; window checks.
            </div>
          </div>
        </section>

        {/* Minimal 3-Column Editorial Index */}
        <section className="border-t border-[#dcdce0] pt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <span className="font-mono-code text-xs text-[#853bce]">01 / ORDERS</span>
            <h2 className="text-[16px] font-semibold text-[#13111c]">
              Delivery &amp; Refund Ledger
            </h2>
            <p className="text-[14px] leading-[22px] text-[#545260]">
              Customers inspect delivery dates, category eligibility, and live refund status for
              their own orders only.
            </p>
          </div>

          <div className="space-y-2">
            <span className="font-mono-code text-xs text-[#853bce]">02 / AGENT</span>
            <h2 className="text-[16px] font-semibold text-[#13111c]">
              Policy-Grounded Resolution
            </h2>
            <p className="text-[14px] leading-[22px] text-[#545260]">
              The support agent verifies missing order IDs, queries local policy rules, and delegates
              execution to deterministic APIs.
            </p>
          </div>

          <div className="space-y-2">
            <span className="font-mono-code text-xs text-[#853bce]">03 / ESCALATIONS</span>
            <h2 className="text-[16px] font-semibold text-[#13111c]">
              Specialist Review Queue
            </h2>
            <p className="text-[14px] leading-[22px] text-[#545260]">
              Requests exceeding ₹5,000 or flagged for review are routed to support staff with full
              order and chat context.
            </p>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-[#dcdce0] py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#545260]">
          <span>NeedHelp? Support Platform</span>
          <span className="font-mono-code">PostgreSQL · Express · React · Gemini</span>
        </div>
      </footer>
    </div>
  );
}
