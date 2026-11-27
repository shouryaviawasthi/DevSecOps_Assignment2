import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, ShoppingCartIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff = user?.role === 'support_agent' || user?.role === 'admin';

  const navItems = isStaff
    ? [{ to: '/staff', label: 'Support Desk' }]
    : [
        { to: '/dashboard', label: 'Overview' },
        { to: '/orders', label: 'Orders' },
        { to: '/tickets/new', label: 'New Ticket' },
      ];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#13111c] flex flex-col">
      <header className="bg-white border-b border-[#dcdce0] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              {/* <span className="w-2.5 h-2.5 rounded-[2px] bg-[#853bce]" /> */}
              <ShoppingCartIcon className="w-4.5 h-4.5 rounded-[2px] text-[#853bce]" />
              <span className="font-semibold text-[15px] text-[#13111c] tracking-tight">
                NeedHelp?
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-[#efeff2] text-[#13111c]'
                        : 'text-[#545260] hover:text-[#13111c] hover:bg-[#f7f7f8]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <div className="flex items-center gap-2 text-[13px]">
              <span className="font-medium text-[#13111c]">{user?.name}</span>
              <span className="text-[#dcdce0]">/</span>
              <span className="text-[#545260] capitalize">{user?.role.replace('_', ' ')}</span>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#dcdce0] text-[12px] font-medium text-[#545260] hover:text-[#13111c] hover:bg-[#f7f7f8] cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-1.5 rounded-[4px] text-[#545260] hover:bg-[#efeff2]"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#dcdce0] bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-[4px] text-sm font-medium text-[#13111c] hover:bg-[#f7f7f8]"
              >
                {item.label}
              </Link>
            ))}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded-[4px] text-sm font-medium text-rose-700 hover:bg-rose-50"
            >
              Sign out ({user?.name})
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}
