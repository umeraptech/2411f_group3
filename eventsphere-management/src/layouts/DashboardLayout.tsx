import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Building2,
  Grid3X3,
  Clock,
  BarChart3,
  Compass,
  Ticket,
  MessageSquare,
  LifeBuoy,
  UserCircle,
  Bell,
  Search,
  LogOut,
  Menu,
  X,
  CheckCheck,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getNavItemsForRole(role: string): NavItem[] {
  if (role === 'admin' || role === 'organizer') {
    return [
      { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
      { to: '/admin/expos', label: 'Expo Events', icon: CalendarDays },
      { to: '/admin/exhibitors', label: 'Exhibitors', icon: Building2 },
      { to: '/admin/booths', label: 'Booth Floor Plan', icon: Grid3X3 },
      { to: '/admin/schedule', label: 'Schedule', icon: Clock },
      { to: '/admin/analytics', label: 'Analytics & CSV', icon: BarChart3 },
      { to: '/messages', label: 'Messages', icon: MessageSquare },
      { to: '/feedback', label: 'Support & Feedback', icon: LifeBuoy },
    ];
  }

  if (role === 'exhibitor') {
    return [
      { to: '/exhibitor/expos', label: 'Expo Registrations', icon: CalendarDays },
      { to: '/exhibitor/booths', label: 'Booth Selection', icon: Grid3X3 },
      { to: '/exhibitor/profile', label: 'Company Profile', icon: Briefcase },
      { to: '/attendee/schedule', label: 'Event Schedule', icon: Clock },
      { to: '/messages', label: 'Messages', icon: MessageSquare },
      { to: '/feedback', label: 'Support & Feedback', icon: LifeBuoy },
    ];
  }

  return [
    { to: '/attendee/discover', label: 'Discover Expos', icon: Compass },
    { to: '/attendee/registrations', label: 'My Registrations', icon: Ticket },
    { to: '/attendee/exhibitors', label: 'Exhibitor Directory', icon: Building2 },
    { to: '/attendee/schedule', label: 'Event Schedule', icon: Clock },
    { to: '/messages', label: 'Messages', icon: MessageSquare },
    { to: '/feedback', label: 'Feedback & Support', icon: LifeBuoy },
  ];
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, notifications, unreadCount, logout, markNotificationRead, markAllNotificationsRead } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const navItems = getNavItemsForRole(user.role);
  const currentNav = navItems.find((n) => location.pathname.startsWith(n.to));

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    if (user.role === 'admin' || user.role === 'organizer') {
      navigate(`/admin/expos?q=${encodeURIComponent(q)}`);
    } else if (user.role === 'exhibitor') {
      navigate(`/exhibitor/expos?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/attendee/discover?q=${encodeURIComponent(q)}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0B1933] text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <NavLink to="/" className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            EventSphere
          </NavLink>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 pt-5 pb-2">
          <div className="text-[11px] font-medium text-slate-400 capitalize">
            {user.role} Workspace
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-violet-700 text-white'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`
            }
          >
            <UserCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">Account Profile</span>
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/8 hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden text-slate-400 sm:inline">EventSphere</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="font-display font-semibold text-slate-900 truncate">
                {currentNav?.label || 'Workspace'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search expos..."
                className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none"
              />
            </form>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-700 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="font-display text-sm font-semibold text-slate-900">
                        Notifications ({unreadCount})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:text-violet-800"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.slice(0, 10).map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={async () => {
                              if (!n.read) await markNotificationRead(n._id);
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                              !n.read ? 'bg-violet-50/40' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                {n.createdAt.slice(0, 10)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile Summary */}
            <NavLink
              to="/profile"
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-2.5 py-1.5 hover:bg-slate-50"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-md object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0B1933] font-display text-xs font-semibold text-white">
                  {user.fullName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="hidden text-left sm:block">
                <div className="text-xs font-semibold text-slate-900 leading-tight whitespace-nowrap">
                  {user.fullName}
                </div>
                <div className="text-[11px] text-slate-500 capitalize leading-tight">
                  {user.role}
                </div>
              </div>
            </NavLink>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
