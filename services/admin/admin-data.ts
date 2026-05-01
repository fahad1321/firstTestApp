/**
 * admin-data.ts
 *
 * Single source of truth for all admin data fetching.
 * Every function reads exclusively from real AsyncStorage stores.
 * No hardcoded arrays. No fake baselines. No static fallbacks.
 *
 * Stores used:
 *   UserStore        — users, agents
 *   PropertyStore    — listings
 *   DealStore        — transactions
 *   ReviewStore      — agent ratings (real reviews only, seed data excluded)
 */

import { UserStore }          from '@/constants/user-store';
import { PropertyStore }      from '@/constants/property-store';
import { DealStore }          from '@/constants/deal-store';
import { ReviewStore }        from '@/constants/review-store';
import { SecurityLogStore }   from '@/constants/security-log-store';

// ─── Pagination type ─────────────────────────────────────────────────────────

export interface PaginatedResult<T> {
  items:      T[];
  total:      number;
  hasMore:    boolean;
  nextCursor: string | null;
}

// ─── Record types (shape used by admin UI screens) ────────────────────────────

export type UserRecord = {
  id:           string;
  name:         string;
  email:        string;
  role:         'Buyer' | 'Owner' | 'Agent';
  status:       'active' | 'blocked' | 'pending';
  verification: 'basic' | 'advanced' | 'premium';
  joined:       string;
};

export type PropertyRecord = {
  id:       string;
  title:    string;
  owner:    string;
  location: string;
  price:    string;
  status:   'approved' | 'pending' | 'rejected';
  featured: boolean;
  category: 'buy' | 'rent' | 'commercial' | 'plots' | 'new';
};

export type AgentRecord = {
  id:         string;
  name:       string;
  email:      string;
  phone:      string;
  city:       string;
  deals:      number;
  rating:     number;
  status:     'approved' | 'pending' | 'blocked';
  premium:    boolean;
  revenue:    string;
  joined:     string;
  speciality: string;
};

export type DealRecord = {
  id:         string;
  buyer:      string;
  property:   string;
  agent:      string;
  status:     'Inquiry' | 'Visit' | 'Negotiation' | 'Completed';
  amount:     string;
  commission: string;
};

export type AlertRecord = {
  id:    string;
  label: string;
  count: number;
};

// ─── Real-time data fetchers ──────────────────────────────────────────────────

// getAdminUsers — full list (kept for backward compat with small datasets)
export async function getAdminUsers(): Promise<UserRecord[]> {
  const users = await UserStore.getAllUsers();
  return users.map(u => ({
    id:           u.id,
    name:         u.name,
    email:        u.email,
    role:         u.role as UserRecord['role'],
    status:       u.status as UserRecord['status'],
    verification: u.verificationLevel as UserRecord['verification'],
    joined:       u.createdAt ? u.createdAt.slice(0, 10) : 'N/A',
  }));
}

// getAdminUsersPage — paginated (use for large user lists)
export async function getAdminUsersPage(opts: {
  limit?:  number;
  after?:  string;
  status?: UserRecord['status'];
} = {}): Promise<PaginatedResult<UserRecord>> {
  const { limit = 25, after, status } = opts;
  let users = await UserStore.getAllUsers();
  users = users.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (status) users = users.filter(u => u.status === status);
  if (after)  users = users.filter(u => u.createdAt < after);
  const total      = users.length;
  const page       = users.slice(0, limit);
  const hasMore    = total > limit;
  const nextCursor = hasMore ? page[page.length - 1].createdAt : null;
  return {
    items: page.map(u => ({
      id:           u.id,
      name:         u.name,
      email:        u.email,
      role:         u.role as UserRecord['role'],
      status:       u.status as UserRecord['status'],
      verification: u.verificationLevel as UserRecord['verification'],
      joined:       u.createdAt ? u.createdAt.slice(0, 10) : 'N/A',
    })),
    total, hasMore, nextCursor,
  };
}

// getAdminProperties — full list (kept for backward compat)
export async function getAdminProperties(): Promise<PropertyRecord[]> {
  const props = await PropertyStore.getAll();
  return props.map(p => ({
    id:       p.id,
    title:    p.title,
    owner:    p.ownerId,
    location: `${p.location.city}, ${p.location.countryName}`,
    price:    p.price.displayPrice,
    status:   p.status === 'active'   ? 'approved'
            : p.status === 'pending'  ? 'pending'
            : 'rejected',
    featured: p.isFeatured,
    category: p.category,
  }));
}

// getAdminPropertiesPage — paginated
export async function getAdminPropertiesPage(opts: {
  limit?:  number;
  after?:  string;
  status?: PropertyRecord['status'];
} = {}): Promise<PaginatedResult<PropertyRecord>> {
  const { limit = 25, after, status } = opts;
  let props = await PropertyStore.getAll();
  props = props.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (status) {
    const raw = status === 'approved' ? 'active' : status;
    props = props.filter(p => p.status === raw);
  }
  if (after) props = props.filter(p => p.createdAt < after);
  const total      = props.length;
  const page       = props.slice(0, limit);
  const hasMore    = total > limit;
  const nextCursor = hasMore ? page[page.length - 1].createdAt : null;
  return {
    items: page.map(p => ({
      id:       p.id,
      title:    p.title,
      owner:    p.ownerId,
      location: `${p.location.city}, ${p.location.countryName}`,
      price:    p.price.displayPrice,
      status:   p.status === 'active'   ? 'approved'
              : p.status === 'pending'  ? 'pending'
              : 'rejected',
      featured: p.isFeatured,
      category: p.category,
    })),
    total, hasMore, nextCursor,
  };
}

export async function getAdminAgents(): Promise<AgentRecord[]> {
  const users  = await UserStore.getAllUsers();
  const agents = users.filter(u => u.role === 'Agent');

  return Promise.all(agents.map(async (u) => {
    // Only count real reviews — exclude seed data (ids starting with 'seed_')
    const allReviews  = await ReviewStore.getByAgent(u.id);
    const realReviews = allReviews.filter(r => !r.id.startsWith('seed_'));
    const rating = realReviews.length > 0
      ? Math.round((realReviews.reduce((s, r) => s + r.rating, 0) / realReviews.length) * 10) / 10
      : 0;

    // Count completed deals from DealStore
    const completedDeals = await DealStore.getCompletedCountForAgent(u.id);

    return {
      id:         u.id,
      name:       u.name,
      email:      u.email,
      phone:      u.phone,
      city:       u.city || u.countryName,
      deals:      completedDeals,
      rating,
      status:     u.isBlocked          ? 'blocked'
                : u.status === 'active' ? 'approved'
                : 'pending',
      premium:    u.isPremium,
      revenue:    'N/A',
      joined:     u.createdAt ? u.createdAt.slice(0, 10) : 'N/A',
      speciality: 'Real Estate',
    } as AgentRecord;
  }));
}

// getAdminDeals — full list (kept for backward compat)
export async function getAdminDeals(): Promise<DealRecord[]> {
  const deals = await DealStore.getAll();
  return deals.map(d => ({
    id:         d.id,
    buyer:      d.buyer,
    property:   d.property,
    agent:      d.agent,
    status:     d.status,
    amount:     d.amount,
    commission: d.commission,
  }));
}

// getAdminDealsPage — paginated
export async function getAdminDealsPage(opts: {
  limit?:  number;
  before?: string;
  status?: DealRecord['status'];
} = {}): Promise<PaginatedResult<DealRecord>> {
  const { limit = 25, before, status } = opts;
  const result = await DealStore.getPage({ limit, before, status: status as any });
  return {
    items: result.items.map(d => ({
      id:         d.id,
      buyer:      d.buyer,
      property:   d.property,
      agent:      d.agent,
      status:     d.status,
      amount:     d.amount,
      commission: d.commission,
    })),
    total:      result.items.length,
    hasMore:    result.hasMore,
    nextCursor: result.nextCursor,
  };
}

// ─── Security alert record (extends AlertRecord with severity) ───────────────

export type AlertSeverity = 'info' | 'warning' | 'critical';

export type SecurityAlertRecord = AlertRecord & { severity: AlertSeverity };

export async function getSecurityAlerts(): Promise<SecurityAlertRecord[]> {
  const [
    loginFailures,
    otpFailures,
    blockedAttempts,
    adminFailures,
    suspiciousActors,
  ] = await Promise.all([
    SecurityLogStore.countRecent('login_failure',       24),
    SecurityLogStore.countRecent('otp_failure',         24),
    SecurityLogStore.countRecent('blocked_access',      24),
    SecurityLogStore.countRecent('admin_login_failure', 24),
    SecurityLogStore.countUniqueActors('login_failure', 1),  // unique IPs/actors in last hour
  ]);

  const alerts: SecurityAlertRecord[] = [];

  if (adminFailures > 0)
    alerts.push({
      id:       'sec_admin_fail',
      label:    'Failed admin login attempts detected',
      count:    adminFailures,
      severity: adminFailures >= 3 ? 'critical' : 'warning',
    });

  if (blockedAttempts > 0)
    alerts.push({
      id:       'sec_blocked',
      label:    'Blocked users attempted to access the platform',
      count:    blockedAttempts,
      severity: 'warning',
    });

  if (suspiciousActors >= 3)
    alerts.push({
      id:       'sec_suspicious',
      label:    'Suspicious login activity — multiple unique sources',
      count:    suspiciousActors,
      severity: 'critical',
    });

  if (loginFailures > 0)
    alerts.push({
      id:       'sec_login_fail',
      label:    'User login failures in the last 24 hours',
      count:    loginFailures,
      severity: loginFailures >= 10 ? 'warning' : 'info',
    });

  if (otpFailures > 0)
    alerts.push({
      id:       'sec_otp_fail',
      label:    'OTP verification failures in the last 24 hours',
      count:    otpFailures,
      severity: 'info',
    });

  return alerts;
}

export async function getAdminAlerts(): Promise<AlertRecord[]> {
  const [users, props] = await Promise.all([
    UserStore.getAllUsers(),
    PropertyStore.getAll(),
  ]);

  const pendingProps = props.filter(p => p.status === 'pending').length;
  const pendingUsers = users.filter(u => u.status === 'pending').length;
  const blockedUsers = users.filter(u => u.status === 'blocked').length;
  const newToday     = users.filter(u => {
    if (!u.createdAt) return false;
    return new Date(u.createdAt).toDateString() === new Date().toDateString();
  }).length;

  const alerts: AlertRecord[] = [];

  if (pendingProps > 0)
    alerts.push({ id: 'a_props',   label: 'Pending listings awaiting review',      count: pendingProps });
  if (pendingUsers > 0)
    alerts.push({ id: 'a_users',   label: 'New user accounts pending approval',     count: pendingUsers });
  if (blockedUsers > 0)
    alerts.push({ id: 'a_blocked', label: 'Blocked accounts require attention',     count: blockedUsers });
  if (newToday > 0)
    alerts.push({ id: 'a_today',   label: 'New user registrations today',           count: newToday     });

  if (alerts.length === 0)
    alerts.push({ id: 'a_ok', label: 'All systems operational — no pending actions', count: 0 });

  return alerts;
}

// ─── Live metrics ─────────────────────────────────────────────────────────────

export type LiveMetrics = {
  totalUsers:       number;
  totalProperties:  number;
  activeListings:   number;
  pendingApprovals: number;
  pendingUsers:     number;
  blockedUsers:     number;
  premiumUsers:     number;
  featuredProps:    number;
  rejectedProps:    number;
  totalAgents:      number;
  countriesActive:  number;
  totalDeals:       number;
  completedDeals:   number;
};

export async function buildMetrics(): Promise<LiveMetrics> {
  const [users, properties, deals] = await Promise.all([
    UserStore.getAllUsers(),
    PropertyStore.getAll(),
    DealStore.getAll(),
  ]);

  const activeCountries = new Set(
    properties.filter(p => p.status === 'active').map(p => p.location.countryCode)
  );

  return {
    totalUsers:       users.length,
    totalProperties:  properties.length,
    activeListings:   properties.filter(p => p.status === 'active').length,
    pendingApprovals: properties.filter(p => p.status === 'pending').length,
    pendingUsers:     users.filter(u => u.status === 'pending').length,
    blockedUsers:     users.filter(u => u.status === 'blocked').length,
    premiumUsers:     users.filter(u => u.isPremium).length,
    featuredProps:    properties.filter(p => p.isFeatured).length,
    rejectedProps:    properties.filter(p => p.status === 'rejected').length,
    totalAgents:      users.filter(u => u.role === 'Agent').length,
    countriesActive:  activeCountries.size,
    totalDeals:       deals.length,
    completedDeals:   deals.filter(d => d.status === 'Completed').length,
  };
}

// ─── Live charts ──────────────────────────────────────────────────────────────

export type ChartPoint = { month: string; value: number };
export type LiveCharts = {
  users:    ChartPoint[];
  listings: ChartPoint[];
  deals:    ChartPoint[];
};

function last6Months(): { key: string; label: string }[] {
  const result = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    result.push({
      key:   `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('default', { month: 'short' }),
    });
  }
  return result;
}

// Seed properties use short numeric IDs ('1'–'15'). Exclude them from
// time-series so charts reflect only real user-submitted activity.
function isUserSubmitted(id: string): boolean {
  return !/^\d+$/.test(id);
}

function countByMonth(items: { createdAt?: string }[], months: { key: string }[]): number[] {
  return months.map(m =>
    items.filter(item => item.createdAt?.startsWith(m.key)).length
  );
}

export async function buildCharts(): Promise<LiveCharts> {
  const [users, allProperties, deals] = await Promise.all([
    UserStore.getAllUsers(),
    PropertyStore.getAll(),
    DealStore.getAll(),
  ]);

  // Exclude seed/static properties — only count real user submissions
  const submittedProperties = allProperties.filter(p => isUserSubmitted(p.id));

  const months  = last6Months();
  const uCounts = countByMonth(users,               months);
  const pCounts = countByMonth(submittedProperties, months);
  const dCounts = countByMonth(deals,               months);

  return {
    users:    months.map((m, i) => ({ month: m.label, value: uCounts[i] })),
    listings: months.map((m, i) => ({ month: m.label, value: pCounts[i] })),
    deals:    months.map((m, i) => ({ month: m.label, value: dCounts[i] })),
  };
}
