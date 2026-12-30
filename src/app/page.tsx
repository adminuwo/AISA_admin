'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  API_BASE_URL,
  clearAuthSession,
  getAuthToken,
  getStoredUser,
} from '@/lib/api';
import {
  Users,
  Bot,
  CreditCard,
  LifeBuoy,
  MessageSquare,
  LayoutDashboard,
  Search,
  RefreshCw,
  Download,
  Eye,
  ChevronDown,
  Calendar,
  LogOut,
  Sparkles,
  Plus,
  Pencil,
} from 'lucide-react';

const ADMIN_EMAIL = 'sonaligupta@uwo24.com';

type TabKey = 'overview' | 'users' | 'agents' | 'payments' | 'plans' | 'support' | 'feedback';

interface OverviewData {
  totalUsers: number;
  blockedUsers: number;
  totalAgents: number;
  totalPayments: number;
  totalRevenue: number;
  openTickets: number;
  totalFeedback: number;
  totalGuests: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userSort, setUserSort] = useState<'newest' | 'oldest' | 'az' | 'za'>('newest');
  const [userRange, setUserRange] = useState('all');
  const [userPlatform, setUserPlatform] = useState<'all' | 'android' | 'ios' | 'web'>('all');
  const [userPlanFilter, setUserPlanFilter] = useState<'all' | 'free' | 'premium' | 'suspended'>('all');
  const [platformCounts, setPlatformCounts] = useState({ all: 0, android: 0, ios: 0, web: 0 });
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [assignPlan, setAssignPlan] = useState('free');
  const [assignVoiceTopUp, setAssignVoiceTopUp] = useState(false);
  const [planMenuOpen, setPlanMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const [agents, setAgents] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentSummary, setPaymentSummary] = useState({
    totalRevenue: 0,
    paidCount: 0,
    averageTicket: 0,
    refundedCount: 0,
  });
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentRange, setPaymentRange] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState<'all' | 'paid' | 'refunded'>('all');
  const [tickets, setTickets] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [replyFeedback, setReplyFeedback] = useState<any | null>(null);
  const [replySubject, setReplySubject] = useState('Response to your AISA Feedback');
  const [replyMessage, setReplyMessage] = useState('');
  const [plans, setPlans] = useState<any[]>([]);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const mainRef = React.useRef<HTMLElement | null>(null);
  const [planForm, setPlanForm] = useState({
    key: '',
    name: '',
    price: '0',
    billingCycle: 'monthly',
    customBillingCycle: '',
    description: '',
    features: '',
    isActive: true,
  });

  useEffect(() => {
    const token = getAuthToken();
    const stored = getStoredUser();
    if (!token || !stored?.email) {
      router.replace('/login');
      return;
    }
    setUser(stored);
    setReady(true);
  }, [router]);

  const apiFetch = useCallback(async (path: string, options?: RequestInit) => {
    const token = getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string>),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}/admin${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
    if (res.status === 401) {
      clearAuthSession();
      router.replace('/login');
      throw new Error('Session expired. Please log in again.');
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || json?.error || 'Request failed');
    }
    return json;
  }, [router]);

  const loadTab = useCallback(
    async (tab: TabKey) => {
      if (!ready) return;
      setLoading(true);
      setError('');
      try {
        if (tab === 'overview') {
          const res = await apiFetch('/overview');
          setOverview(res.data);
        } else if (tab === 'users') {
          const params = new URLSearchParams();
          params.set('page', String(userPage));
          params.set('limit', '25');
          params.set('sort', userSort);
          params.set('range', userRange);
          params.set('platform', userPlatform);
          params.set('planFilter', userPlanFilter);
          if (userSearch) params.set('q', userSearch);
          const res = await apiFetch(`/users?${params.toString()}`);
          setUsers(res.data || []);
          setUserTotalPages(res.pagination?.totalPages || 1);
          setUserTotal(res.pagination?.total || 0);
          if (res.platformCounts) setPlatformCounts(res.platformCounts);
        } else if (tab === 'agents') {
          const res = await apiFetch('/agents');
          setAgents(res.data || []);
        } else if (tab === 'payments') {
          const params = new URLSearchParams();
          params.set('range', paymentRange);
          params.set('status', paymentStatus);
          if (paymentSearch) params.set('q', paymentSearch);
          const res = await apiFetch(`/payments?${params.toString()}`);
          setPayments(res.data || []);
          if (res.summary) setPaymentSummary(res.summary);
        } else if (tab === 'plans') {
          const res = await apiFetch('/plans');
          setPlans(res.data || []);
        } else if (tab === 'support') {
          const res = await apiFetch('/support');
          setTickets(res.data || []);
        } else if (tab === 'feedback') {
          const res = await apiFetch('/feedback');
          setFeedback(res.data || []);
        }
      } catch (err: any) {
        setError(err?.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, ready, userSearch, userPage, userSort, userRange, userPlatform, userPlanFilter, paymentSearch, paymentRange, paymentStatus]
  );

  useEffect(() => {
    if (ready) {
      loadTab(activeTab);
    }
  }, [ready, activeTab, loadTab]);

  const exportUsersCsv = async (range: 'today' | 'yesterday' | 'all') => {
    setExportMenuOpen(false);
    try {
      const res = await apiFetch(`/users/export?range=${range}`);
      const rowsData = res.data || [];
      const headers = ['S.No.', 'Name', 'Email', 'Role', 'Device OS', 'Plan', 'Status', 'Joined'];
      const rows = rowsData.map((u: any, idx: number) => [
        idx + 1,
        u.name || '-',
        u.email || '-',
        (u.role || 'user').toUpperCase(),
        u.deviceOs || 'Web',
        (u.plan || 'free').toUpperCase(),
        u.isBlocked ? 'Blocked' : 'Active',
        u.createdAt ? new Date(u.createdAt).toLocaleString() : '-',
      ]);
      const csv = [headers, ...rows]
        .map((r) => r.map((v: any) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aisa-users-${range}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err?.message || 'Failed to export users');
    }
  };

  const toggleBlockUser = async (id: string, currentBlocked: boolean) => {
    try {
      await apiFetch(`/users/${id}/block`, {
        method: 'PATCH',
        body: JSON.stringify({ isBlocked: !currentBlocked }),
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === id ? { ...u, isBlocked: !currentBlocked } : u))
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to update user');
    }
  };

  const handleAssignPlan = async (id: string, plan: string, voiceTopUp: boolean) => {
    try {
      await apiFetch(`/users/${id}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({ plan, voiceTopUp }),
      });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === id
            ? { ...u, plan, subscription: { ...(u.subscription || {}), voiceTopUp } }
            : u
        )
      );
      setSelectedUser((prev: any) =>
        prev
          ? { ...prev, plan, subscription: { ...(prev.subscription || {}), voiceTopUp } }
          : null
      );
      setToastMessage(
        `Plan updated to ${plan.toUpperCase()}${voiceTopUp ? ' + Voice Top-Up' : ''} successfully!`
      );
      setTimeout(() => setToastMessage(''), 3000);
    } catch (err: any) {
      setError(err?.message || 'Failed to assign plan');
    }
  };

  const updateTicketStatus = async (id: string, status: string) => {
    try {
      await apiFetch(`/support/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setTickets((prev) =>
        prev.map((t) => (t._id === id ? { ...t, status } : t))
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to update ticket');
    }
  };

  const handleSavePlanForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const finalCycle =
        planForm.billingCycle === 'custom'
          ? planForm.customBillingCycle.trim() || 'custom'
          : planForm.billingCycle;
      const payload = {
        key: planForm.key.trim().toLowerCase(),
        name: planForm.name.trim(),
        price: Number(planForm.price || 0),
        billingCycle: finalCycle,
        description: planForm.description.trim(),
        features: planForm.features
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean),
        isActive: planForm.isActive,
      };
      if (editingPlan?._id) {
        const res = await apiFetch(`/plans/${editingPlan._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setPlans((prev) => prev.map((p) => (p._id === editingPlan._id ? res.data : p)));
        setToastMessage(`Plan "${res.data.name}" updated!`);
      } else {
        const res = await apiFetch('/plans', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setPlans((prev) => [...prev, res.data]);
        setToastMessage(`Plan "${res.data.name}" created!`);
      }
      setEditingPlan(null);
      setPlanModalOpen(false);
      setPlanForm({
        key: '',
        name: '',
        price: '0',
        billingCycle: 'monthly',
        customBillingCycle: '',
        description: '',
        features: '',
        isActive: true,
      });
      setTimeout(() => setToastMessage(''), 3000);
    } catch (err: any) {
      setError(err?.message || 'Failed to save plan');
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    router.replace('/login');
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-700">
        Loading...
      </div>
    );
  }

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
    { key: 'agents', label: 'AI Agents', icon: <Bot className="w-4 h-4" /> },
    { key: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
    { key: 'plans', label: 'Plans', icon: <Sparkles className="w-4 h-4" /> },
    { key: 'support', label: 'Support', icon: <LifeBuoy className="w-4 h-4" /> },
    { key: 'feedback', label: 'Feedback', icon: <MessageSquare className="w-4 h-4" /> },
  ];

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gradient-to-br from-cyan-50/70 via-slate-50 to-purple-50/70 text-slate-900">
      <header className="shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/images/aisa-mark.png"
            alt="AISA Logo"
            className="h-9 w-9 object-contain"
          />
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">AISA™ Admin Portal</h1>
            <p className="text-[11px] text-slate-500">Management &amp; Analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span>{user?.email}</span>
          <button
            onClick={() => loadTab(activeTab)}
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <aside className="w-64 shrink-0 border-r border-slate-200 bg-white p-4 overflow-y-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-3 mb-3">
            Admin Menu
          </div>
          <nav className="flex flex-col gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                  activeTab === t.key
                    ? 'bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </nav>
        </aside>

        <main ref={mainRef} className="flex-1 overflow-y-auto p-6">
          <div className="max-w-6xl">
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {error}
              </div>
            )}

            {activeTab === 'overview' && overview && (
              <div className="space-y-5">
                <div className="rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 p-6 text-white shadow-sm flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">Welcome back, Admin</h2>
                    <p className="text-cyan-50 text-sm mt-1">
                      Live overview of AISA™ users, revenue, agents, and support.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Users', value: overview.totalUsers, color: 'text-indigo-600' },
                    { label: 'Blocked Users', value: overview.blockedUsers, color: 'text-rose-600' },
                    { label: 'AI Agents', value: overview.totalAgents, color: 'text-violet-600' },
                    { label: 'Successful Payments', value: overview.totalPayments, color: 'text-amber-600' },
                    { label: 'Total Revenue', value: `₹${overview.totalRevenue}`, color: 'text-emerald-600' },
                    { label: 'Open Support Tickets', value: overview.openTickets, color: 'text-sky-600' },
                    { label: 'Total Feedback', value: overview.totalFeedback, color: 'text-teal-600' },
                    { label: 'Guest Sessions', value: overview.totalGuests, color: 'text-slate-700' },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-sm transition"
                    >
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        {card.label}
                      </div>
                      <div className={`text-2xl font-bold mt-2 ${card.color}`}>{card.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Target Device Platform:
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                      {userPlatform === 'all' && `All Platforms (${platformCounts.all})`}
                      {userPlatform === 'android' && `🤖 ${platformCounts.android} Android`}
                      {userPlatform === 'ios' && `🍎 ${platformCounts.ios} iOS (App Store)`}
                      {userPlatform === 'web' && `🌐 ${platformCounts.web} Web`}
                    </span>
                  </div>
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-slate-100 p-1">
                    {(
                      [
                        { key: 'all', label: `ALL (${platformCounts.all})` },
                        { key: 'android', label: `🤖 ANDROID (${platformCounts.android})` },
                        { key: 'ios', label: `🍎 iOS (${platformCounts.ios})` },
                        { key: 'web', label: `🌐 WEB (${platformCounts.web})` },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.key}
                        onClick={() => {
                          setUserPlatform(p.key);
                          setUserPage(1);
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                          userPlatform === p.key
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        value={userSearch}
                        onChange={(e) => {
                          setUserSearch(e.target.value);
                          setUserPage(1);
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && loadTab('users')}
                        placeholder="Search by name or email..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900"
                      />
                    </div>
                    <button
                      onClick={() => loadTab('users')}
                      className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
                    >
                      Search
                    </button>
                    <select
                      value={userSort}
                      onChange={(e) => {
                        setUserSort(e.target.value as 'newest' | 'oldest' | 'az' | 'za');
                        setUserPage(1);
                      }}
                      className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800"
                    >
                      <option value="newest">Sort: New to Old</option>
                      <option value="oldest">Sort: Old to New</option>
                      <option value="az">Sort: A to Z</option>
                      <option value="za">Sort: Z to A</option>
                    </select>
                    <div className="relative inline-flex items-center">
                      <Calendar className="w-4 h-4 text-amber-600 absolute left-3 pointer-events-none" />
                      <select
                        value={userRange}
                        onChange={(e) => {
                          setUserRange(e.target.value);
                          setUserPage(1);
                        }}
                        className="pl-9 pr-3 py-2 rounded-lg bg-white border border-amber-300 text-sm font-medium text-slate-800"
                      >
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="7d">Last 7 Days</option>
                        <option value="30d">Last 30 Days</option>
                        <option value="60d">Last 60 Days</option>
                        <option value="90d">Last 90 Days</option>
                        <option value="3m">Last 3 Months</option>
                        <option value="6m">Last 6 Months</option>
                        <option value="9m">Last 9 Months</option>
                        <option value="1y">Last 1 Year</option>
                        <option value="all">All Time</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 relative">
                    <div className="relative">
                      <button
                        onClick={() => setExportMenuOpen((o) => !o)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export to Excel
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {exportMenuOpen && (
                        <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-slate-200 shadow-lg z-30 py-2">
                          <div className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                            Select Date Range
                          </div>
                          <button
                            onClick={() => exportUsersCsv('today')}
                            className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 flex items-center justify-between"
                          >
                            <span className="flex items-center gap-2 font-medium text-slate-800">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              Today&apos;s Users
                            </span>
                            <span className="text-xs text-slate-400">Today</span>
                          </button>
                          <button
                            onClick={() => exportUsersCsv('yesterday')}
                            className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 flex items-center justify-between"
                          >
                            <span className="flex items-center gap-2 font-medium text-slate-800">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              Yesterday&apos;s Users
                            </span>
                            <span className="text-xs text-slate-400">Yesterday</span>
                          </button>
                          <button
                            onClick={() => exportUsersCsv('all')}
                            className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 flex items-center justify-between"
                          >
                            <span className="flex items-center gap-2 font-medium text-slate-800">
                              <span className="h-2 w-2 rounded-full bg-blue-500" />
                              All Time Users
                            </span>
                            <span className="text-xs text-slate-400">All</span>
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                      {userTotal} Users Found
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  {(
                    [
                      { key: 'all', label: 'ALL' },
                      { key: 'free', label: 'FREE' },
                      { key: 'premium', label: 'PREMIUM' },
                      { key: 'suspended', label: 'SUSPENDED' },
                    ] as const
                  ).map((pf) => (
                    <button
                      key={pf.key}
                      onClick={() => {
                        setUserPlanFilter(pf.key);
                        setUserPage(1);
                      }}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide border transition ${
                        userPlanFilter === pf.key
                          ? 'bg-amber-50 border-amber-300 text-amber-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {pf.label}
                    </button>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase text-slate-400 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 pr-3">S.No.</th>
                        <th className="py-2.5 pr-4">User</th>
                        <th className="py-2.5 pr-4">Role</th>
                        <th className="py-2.5 pr-4">Device OS</th>
                        <th className="py-2.5 pr-4">Subscription Plan</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u, idx) => {
                        const initial = String(u.name || u.email || 'U').trim().charAt(0).toUpperCase();
                        return (
                          <tr key={u._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                            <td className="py-3 pr-3 text-slate-500">
                              {(userPage - 1) * 25 + idx + 1}
                            </td>
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800 font-semibold text-xs">
                                  {initial}
                                </span>
                                <div>
                                  <div className="font-medium text-slate-900">{u.name || '-'}</div>
                                  <div className="text-xs text-slate-500">{u.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium uppercase">
                                {u.role || 'USER'}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-medium">
                                {u.deviceOs || 'Web'}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold uppercase">
                                {u.plan || 'FREE'}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  u.isBlocked
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {u.isBlocked ? 'Blocked' : 'Active'}
                              </span>
                            </td>
                            <td className="py-3">
                              <button
                                onClick={() => {
                                  setSelectedUser(u);
                                  setAssignPlan(String(u.plan || 'free').toLowerCase());
                                  setAssignVoiceTopUp(Boolean(u.subscription?.voiceTopUp));
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-medium"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                View Profile
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
                  <span>
                    Page {userPage} of {userTotalPages} ({userTotal} total)
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={userPage <= 1 || loading}
                      onClick={() => setUserPage((p) => Math.max(p - 1, 1))}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      disabled={userPage >= userTotalPages || loading}
                      onClick={() => setUserPage((p) => Math.min(p + 1, userTotalPages))}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
                </div>
              </div>
            )}

            {activeTab === 'agents' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 overflow-x-auto shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">AI Agents</h2>
                    <p className="text-xs text-slate-500">All registered AI agents and their status</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                    {agents.length} Records
                  </span>
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-4">Agent</th>
                      <th className="py-2 pr-4">Category</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agents.map((a) => (
                      <tr key={a._id} className="border-b border-slate-100">
                        <td className="py-2.5 pr-4">{a.agentName || a.name || a._id}</td>
                        <td className="py-2.5 pr-4">{a.category || '-'}</td>
                        <td className="py-2.5">{a.status || (a.isActive ? 'Active' : 'Inactive')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Total Revenue
                    </div>
                    <div className="text-2xl font-bold text-emerald-600 mt-1">
                      ₹{paymentSummary.totalRevenue.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Gross Collected</div>
                  </div>
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Paid Invoices
                    </div>
                    <div className="text-2xl font-bold text-amber-600 mt-1">
                      {paymentSummary.paidCount}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Successful Txns</div>
                  </div>
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Average Ticket
                    </div>
                    <div className="text-2xl font-bold text-blue-600 mt-1">
                      ₹{paymentSummary.averageTicket.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Per User Average</div>
                  </div>
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Refunded
                    </div>
                    <div className="text-2xl font-bold text-rose-600 mt-1">
                      {paymentSummary.refundedCount}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Reversed Payments</div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span>Live Stream • {paymentSummary.paidCount} Confirmed Invoices</span>
                  </div>
                  <button
                    onClick={() => {
                      const headers = ['User', 'Email', 'Invoice / TXN', 'Amount', 'Status', 'Date'];
                      const rows = payments.map((p) => [
                        p.userId?.name || '-',
                        p.userId?.email || '-',
                        p.invoiceNumber || p.transactionId || p.razorpayPaymentId || p._id,
                        p.amount,
                        p.status,
                        p.createdAt ? new Date(p.createdAt).toLocaleString() : '-',
                      ]);
                      const csv = [headers, ...rows]
                        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
                        .join('\n');
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'aisa-payments.csv';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Excel Export
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={paymentRange}
                    onChange={(e) => setPaymentRange(e.target.value)}
                    className="px-3.5 py-2 rounded-full bg-white border border-amber-300 text-sm font-medium text-slate-800"
                  >
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="yesterday">Yesterday</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="1y">Last 1 Year</option>
                  </select>
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                    <input
                      value={paymentSearch}
                      onChange={(e) => setPaymentSearch(e.target.value)}
                      placeholder="Search invoice number, user name, email, or TXN ID..."
                      className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-slate-200 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'all', label: 'ALL CONFIRMED', count: paymentSummary.paidCount + paymentSummary.refundedCount },
                    { key: 'paid', label: 'PAID', count: paymentSummary.paidCount },
                    { key: 'refunded', label: 'REFUNDED', count: paymentSummary.refundedCount },
                  ].map((pill) => (
                    <button
                      key={pill.key}
                      onClick={() => setPaymentStatus(pill.key as 'all' | 'paid' | 'refunded')}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold border transition ${
                        paymentStatus === pill.key
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {pill.label} ({pill.count})
                    </button>
                  ))}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Transactions &amp; Invoices</h2>
                      <p className="text-xs text-slate-500">
                        Authoritative financial ledger • Confirmed payments &amp; revenue
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                      {payments.length} Records
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {payments.length === 0 ? (
                      <div className="py-8 text-center text-sm text-slate-400">
                        No payment records found.
                      </div>
                    ) : (
                      payments.map((p) => {
                        const txnId = p.transactionId || p.razorpayPaymentId || p._id;
                        const invId = p.invoiceNumber || txnId;
                        const gst =
                          p.gstAmount !== undefined && p.gstAmount !== null
                            ? Number(p.gstAmount).toFixed(2)
                            : (Number(p.amount || 0) * 0.18).toFixed(2);
                        return (
                          <div
                            key={p._id}
                            className="p-4 rounded-2xl border border-amber-200/80 bg-white hover:bg-slate-50/50 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <div className="font-bold text-slate-900 text-sm">
                                  {p.userId?.name || 'Unknown User'}
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {p.userId?.email || '-'} • Invoice:{' '}
                                  <span className="font-semibold text-slate-800">{invId}</span>
                                </div>
                              </div>
                              <div className="font-bold text-emerald-600 text-base">
                                ₹{p.amount}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold uppercase">
                                GATEWAY: {p.gateway || 'RAZORPAY'}
                              </span>
                              <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold uppercase">
                                PLAN: {p.planId || 'PRO'}
                              </span>
                              <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold uppercase">
                                {p.billingCycle || 'MONTHLY'}
                              </span>
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                                GST (18%): ₹{gst}
                              </span>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                              <div>
                                TXN: {txnId} • Date:{' '}
                                {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '-'}
                              </div>
                              <span
                                className={`px-3 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                                  p.status === 'paid'
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                    : 'bg-rose-50 border-rose-200 text-rose-700'
                                }`}
                              >
                                {p.status === 'paid' ? 'PAID' : p.status}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'plans' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Subscription Plans</h2>
                    <p className="text-xs text-slate-500">Manage AISA plans and pricing</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingPlan(null);
                      setPlanForm({
                        key: '',
                        name: '',
                        price: '0',
                        billingCycle: 'monthly',
                        customBillingCycle: '',
                        description: '',
                        features: '',
                        isActive: true,
                      });
                      setPlanModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
                  >
                    <Plus className="w-4 h-4" />
                    Create Plan
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {plans.map((p) => {
                    const displayName = p.name || p.planName || p.title || p.key || 'Plan';
                    const displayPrice =
                      p.price ??
                      p.priceMonthly ??
                      p.amount ??
                      (p.amountPaise !== undefined ? Number(p.amountPaise) / 100 : 0);
                    const displayCycle =
                      p.billingCycle || (p.priceMonthly !== undefined ? 'monthly' : 'plan');
                    return (
                    <div
                      key={p._id}
                      className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-lg font-bold text-slate-900">{displayName}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {p.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="text-2xl font-bold text-indigo-600">
                          ₹{displayPrice}
                          <span className="text-xs font-normal text-slate-500"> / {displayCycle}</span>
                        </div>
                        {p.description && (
                          <p className="text-xs text-slate-600 mt-2">{p.description}</p>
                        )}
                        {Array.isArray(p.features) && p.features.length > 0 && (
                          <ul className="mt-3 space-y-1 text-xs text-slate-700 list-disc list-inside">
                            {p.features.map((f: string, idx: number) => (
                              <li key={idx}>{f}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setEditingPlan(p);
                          const isStandard = ['free', 'monthly', 'yearly', 'one_time'].includes(
                            displayCycle
                          );
                          setPlanForm({
                            key: p.key || '',
                            name: displayName,
                            price: String(displayPrice),
                            billingCycle: isStandard ? displayCycle : 'custom',
                            customBillingCycle: isStandard ? '' : displayCycle,
                            description: p.description || '',
                            features: Array.isArray(p.features) ? p.features.join(', ') : '',
                            isActive: p.isActive !== false,
                          });
                          setPlanModalOpen(true);
                        }}
                        className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit Plan
                      </button>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'support' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 overflow-x-auto shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Support Tickets</h2>
                    <p className="text-xs text-slate-500">User inquiries and issue reports</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                    {tickets.length} Records
                  </span>
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-4">User</th>
                      <th className="py-2 pr-4">Subject</th>
                      <th className="py-2 pr-4">Message</th>
                      <th className="py-2 pr-4">Priority</th>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.map((t) => (
                      <tr key={t._id} className="border-b border-slate-100">
                        <td className="py-2.5 pr-4">
                          {t.userId?.name || t.name || t.userId?.email || t.email || '-'}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {t.subject || t.issueType || '-'}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 max-w-xs truncate">
                          {t.message || '-'}
                        </td>
                        <td className="py-2.5 pr-4">{t.priority || 'normal'}</td>
                        <td className="py-2.5 pr-4 text-slate-500">
                          {t.createdAt ? new Date(t.createdAt).toLocaleString() : '-'}
                        </td>
                        <td className="py-2.5 pr-4">
                          <select
                            value={t.status || 'open'}
                            onChange={(e) => updateTicketStatus(t._id, e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-800"
                          >
                            <option value="open">open</option>
                            <option value="in_progress">in_progress</option>
                            <option value="resolved">resolved</option>
                            <option value="closed">closed</option>
                          </select>
                        </td>
                        <td className="py-2.5">
                          <button
                            onClick={async () => {
                              await apiFetch(`/support/${t._id}`, { method: 'DELETE' });
                              setTickets((prev) => prev.filter((item) => item._id !== t._id));
                            }}
                            className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'feedback' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 overflow-x-auto shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">User Feedback</h2>
                    <p className="text-xs text-slate-500">Ratings, categories, and responses</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                    {feedback.length} Records
                  </span>
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-4">User</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4">Categories</th>
                      <th className="py-2 pr-4">Details</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedback.map((f) => (
                      <tr key={f._id} className="border-b border-slate-100">
                        <td className="py-2.5 pr-4">
                          {f.userId?.name || f.userId?.email || 'Guest'}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              f.type === 'thumbs_up'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {f.type === 'thumbs_up' ? '👍 Thumbs Up' : '👎 Thumbs Down'}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4">
                          {Array.isArray(f.categories) && f.categories.length > 0
                            ? f.categories.join(', ')
                            : '-'}
                        </td>
                        <td className="py-2.5 pr-4">{f.details || '-'}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              f.status === 'solved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {f.status === 'solved' ? '✓ Solved' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4">
                          {f.timestamp ? new Date(f.timestamp).toLocaleString() : '-'}
                        </td>
                        <td className="py-2.5 flex items-center gap-2">
                          <button
                            onClick={async () => {
                              const nextStatus = f.status === 'solved' ? 'pending' : 'solved';
                              await apiFetch(`/feedback/${f._id}/status`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: nextStatus }),
                              });
                              setFeedback((prev) =>
                                prev.map((item) =>
                                  item._id === f._id ? { ...item, status: nextStatus } : item
                                )
                              );
                            }}
                            className={`px-2.5 py-1 rounded text-xs font-medium ${
                              f.status === 'solved'
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {f.status === 'solved' ? 'Reopen' : 'Mark Solved'}
                          </button>
                          {f.userId?.email && (
                            <button
                              onClick={() => {
                                setReplyFeedback(f);
                                setReplySubject('Response to your AISA Feedback');
                                setReplyMessage('');
                              }}
                              className="px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-medium"
                            >
                              Reply
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              await apiFetch(`/feedback/${f._id}`, { method: 'DELETE' });
                              setFeedback((prev) => prev.filter((item) => item._id !== f._id));
                            }}
                            className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900 mb-4">User Profile</h2>
            <div className="space-y-2 text-sm text-slate-700 mb-6">
              <div><span className="font-semibold">Name:</span> {selectedUser.name || '-'}</div>
              <div><span className="font-semibold">Email:</span> {selectedUser.email}</div>
              <div><span className="font-semibold">Role:</span> {(selectedUser.role || 'USER').toUpperCase()}</div>
              <div><span className="font-semibold">Device OS:</span> {selectedUser.deviceOs || 'Web'}</div>
              <div><span className="font-semibold">Plan:</span> {(selectedUser.plan || 'FREE').toUpperCase()}</div>
              <div><span className="font-semibold">Status:</span> {selectedUser.isBlocked ? 'Blocked' : 'Active'}</div>
              <div>
                <span className="font-semibold">Joined:</span>{' '}
                {selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleString() : '-'}
              </div>
              <div className="pt-3 border-t border-slate-100">
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Assign Plan
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <button
                      type="button"
                      onClick={() => setPlanMenuOpen((o) => !o)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 flex items-center justify-between"
                    >
                      <span>
                        {assignPlan === 'free' && 'FREE'}
                        {assignPlan === 'plus' && 'PLUS (₹99/mo)'}
                        {assignPlan === 'pro' && 'PRO (₹299/mo)'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${planMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {planMenuOpen && (
                      <div className="absolute left-0 right-0 bottom-full mb-1 rounded-xl bg-white border border-slate-200 shadow-lg z-50 py-1">
                        {[
                          { value: 'free', label: 'FREE' },
                          { value: 'plus', label: 'PLUS (₹99/mo)' },
                          { value: 'pro', label: 'PRO (₹299/mo)' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setAssignPlan(opt.value);
                              setPlanMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                              assignPlan === opt.value ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleAssignPlan(selectedUser._id, assignPlan, assignVoiceTopUp)}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
                  >
                    Save Plan
                  </button>
                </div>
                <label className="mt-3 inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={assignVoiceTopUp}
                    onChange={(e) => setAssignVoiceTopUp(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>Include Voice-to-Voice Top-Up</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              {String(selectedUser.email || '').toLowerCase() !== ADMIN_EMAIL && (
                <button
                  onClick={async () => {
                    await toggleBlockUser(selectedUser._id, Boolean(selectedUser.isBlocked));
                    setSelectedUser((prev: any) =>
                      prev ? { ...prev, isBlocked: !prev.isBlocked } : null
                    );
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium"
                >
                  {selectedUser.isBlocked ? 'Unblock User' : 'Block User'}
                </button>
              )}
              <button
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {planModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSavePlanForm}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingPlan ? `Edit Plan: ${editingPlan.name || editingPlan.key}` : 'Create New Plan'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setPlanModalOpen(false);
                  setEditingPlan(null);
                }}
                className="text-sm text-slate-500 hover:text-slate-800"
              >
                ✕
              </button>
            </div>
            {!editingPlan && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Plan Key</label>
                <input
                  required
                  value={planForm.key}
                  onChange={(e) => setPlanForm((f) => ({ ...f, key: e.target.value }))}
                  placeholder="e.g. starter, enterprise"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Plan Name</label>
                <input
                  required
                  value={planForm.name}
                  onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Price (₹)</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={planForm.price}
                  onChange={(e) => setPlanForm((f) => ({ ...f, price: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Billing Cycle</label>
              <select
                value={planForm.billingCycle}
                onChange={(e) => setPlanForm((f) => ({ ...f, billingCycle: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
              >
                <option value="free">Free</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="one_time">One Time</option>
                <option value="custom">Custom</option>
              </select>
              {planForm.billingCycle === 'custom' && (
                <input
                  required
                  value={planForm.customBillingCycle}
                  onChange={(e) =>
                    setPlanForm((f) => ({ ...f, customBillingCycle: e.target.value }))
                  }
                  placeholder="Enter custom cycle (e.g. quarterly, weekly, 6 months)"
                  className="mt-2 w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
              <input
                value={planForm.description}
                onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Features (comma separated)
              </label>
              <input
                value={planForm.features}
                onChange={(e) => setPlanForm((f) => ({ ...f, features: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={planForm.isActive}
                onChange={(e) => setPlanForm((f) => ({ ...f, isActive: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>Active</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPlanModalOpen(false);
                  setEditingPlan(null);
                }}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
              >
                {editingPlan ? 'Update Plan' : 'Create Plan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {replyFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiFetch(`/feedback/${replyFeedback._id}/reply`, {
                  method: 'POST',
                  body: JSON.stringify({ subject: replySubject, message: replyMessage }),
                });
                setToastMessage(`Reply sent to ${replyFeedback.userId?.email}!`);
                setReplyFeedback(null);
                setTimeout(() => setToastMessage(''), 3000);
              } catch (err: any) {
                setError(err?.message || 'Failed to send reply');
              }
            }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Reply to {replyFeedback.userId?.name || replyFeedback.userId?.email}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
              <input
                required
                value={replySubject}
                onChange={(e) => setReplySubject(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Message</label>
              <textarea
                required
                rows={4}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Write your response..."
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyFeedback(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
              >
                Send Email
              </button>
            </div>
          </form>
        </div>
      )}

      {toastMessage && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[60] rounded-2xl bg-emerald-600 text-white px-6 py-4 text-sm font-semibold shadow-2xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

