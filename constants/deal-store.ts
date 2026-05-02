import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Types ────────────────────────────────────────────────────────────────────

export type DealStatus = 'Inquiry' | 'Visit' | 'Negotiation' | 'Completed';

/**
 * Payment / escrow lifecycle for a deal.
 *
 * none        → no payment action taken yet
 * deposited   → buyer has deposited funds into escrow
 * held        → escrow confirmed by platform / agent
 * released    → funds released to seller after completion
 * refunded    → funds returned to buyer (deal fell through)
 */
export type PaymentStatus = 'none' | 'deposited' | 'held' | 'released' | 'refunded';

/** Valid payment transitions — prevents illegal escrow state jumps. */
export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  none:      ['deposited'],
  deposited: ['held', 'refunded'],
  held:      ['released', 'refunded'],
  released:  [],
  refunded:  [],
};

export function isValidPaymentTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return PAYMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

// ─── State machine — valid forward and backward transitions ──────────────────
// Admins may move a deal to any adjacent stage (forward or back).
// Jumping multiple stages at once is not permitted.
export const DEAL_TRANSITIONS: Record<DealStatus, DealStatus[]> = {
  Inquiry:     ['Visit'],
  Visit:       ['Inquiry', 'Negotiation'],
  Negotiation: ['Visit',   'Completed'],
  Completed:   ['Negotiation'],
};

/** Returns true when moving from `from` → `to` is a valid transition. */
export function isValidDealTransition(from: DealStatus, to: DealStatus): boolean {
  return DEAL_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface Deal {
  id:            string;
  propertyId:    string;
  property:      string;          // property title (denormalised for display)
  buyerId:       string;
  buyer:         string;          // buyer name
  agentId:       string;
  agent:         string;          // agent name
  amount:        string;          // display price e.g. 'PKR 3.5 Cr'
  amountUSD:     number;          // normalised for sorting/totals
  commission:    string;          // e.g. 'PKR 1.2 Lakh' or 'N/A'
  status:        DealStatus;
  paymentStatus: PaymentStatus;   // escrow / payment lifecycle
  escrowHeld:    boolean;         // true when funds are confirmed in escrow
  createdAt:     string;          // ISO
  updatedAt:     string;          // ISO
}

// ─── Storage ──────────────────────────────────────────────────────────────────

const KEY = 'app_deals';

function makeId(): string {
  return 'deal_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function readAll(): Promise<Deal[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Deal[]) : [];
  } catch { return []; }
}

async function writeAll(deals: Deal[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(deals));
}

// ─── DealStore ────────────────────────────────────────────────────────────────

export const DealStore = {

  // Create a new deal (called when a property inquiry is initiated)
  async create(data: {
    propertyId: string;
    property:   string;
    buyerId:    string;
    buyer:      string;
    agentId:    string;
    agent:      string;
    amount:     string;
    amountUSD:  number;
    commission?: string;
  }): Promise<Deal> {
    const deal: Deal = {
      id:         makeId(),
      propertyId: data.propertyId,
      property:   data.property,
      buyerId:    data.buyerId,
      buyer:      data.buyer,
      agentId:    data.agentId,
      agent:      data.agent,
      amount:     data.amount,
      amountUSD:  data.amountUSD,
      commission: data.commission ?? 'N/A',
      status:        'Inquiry',
      paymentStatus: 'none',
      escrowHeld:    false,
      createdAt:     new Date().toISOString(),
      updatedAt:     new Date().toISOString(),
    };
    const all = await readAll();
    all.unshift(deal);
    await writeAll(all);
    return deal;
  },

  // Get all deals (admin) — use getPage() for large datasets
  async getAll(): Promise<Deal[]> {
    const all = await readAll();
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  // Paginated fetch — cursor is the updatedAt ISO of the last item received
  async getPage(opts: {
    limit?:  number;
    before?: string;   // ISO cursor — items older than this
    status?: DealStatus;
  } = {}): Promise<{ items: Deal[]; hasMore: boolean; nextCursor: string | null }> {
    const { limit = 20, before, status } = opts;
    let all = await readAll();
    all = all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (status) all = all.filter(d => d.status === status);
    if (before) all = all.filter(d => d.updatedAt < before);
    const page       = all.slice(0, limit);
    const hasMore    = all.length > limit;
    const nextCursor = hasMore ? page[page.length - 1].updatedAt : null;
    return { items: page, hasMore, nextCursor };
  },

  // Get deals for a specific buyer
  async getByBuyer(buyerId: string): Promise<Deal[]> {
    const all = await readAll();
    return all.filter(d => d.buyerId === buyerId);
  },

  // Get deals for a specific agent
  async getByAgent(agentId: string): Promise<Deal[]> {
    const all = await readAll();
    return all.filter(d => d.agentId === agentId);
  },

  // Update deal status — enforces the state machine transition rules
  async updateStatus(id: string, status: DealStatus): Promise<void> {
    const all = await readAll();
    const idx = all.findIndex(d => d.id === id);
    if (idx < 0) return;
    if (!isValidDealTransition(all[idx].status, status)) {
      console.warn(`DealStore: invalid transition ${all[idx].status} → ${status}`);
      return;
    }
    all[idx] = { ...all[idx], status, updatedAt: new Date().toISOString() };
    await writeAll(all);
  },

  // Update commission (admin sets after deal closes)
  async updateCommission(id: string, commission: string): Promise<void> {
    const all = await readAll();
    const idx = all.findIndex(d => d.id === id);
    if (idx < 0) return;
    all[idx] = { ...all[idx], commission, updatedAt: new Date().toISOString() };
    await writeAll(all);
  },

  // Delete a deal
  async remove(id: string): Promise<void> {
    const all = await readAll();
    await writeAll(all.filter(d => d.id !== id));
  },

  // Total deal value in USD (for analytics)
  async getTotalValueUSD(): Promise<number> {
    const all = await readAll();
    return all
      .filter(d => d.status === 'Completed')
      .reduce((sum, d) => sum + d.amountUSD, 0);
  },

  // Count completed deals for an agent (used in agent stats)
  async getCompletedCountForAgent(agentId: string): Promise<number> {
    const all = await readAll();
    return all.filter(d => d.agentId === agentId && d.status === 'Completed').length;
  },

  // Record a payment / escrow state change — enforces PaymentStatus transitions
  async recordPayment(id: string, paymentStatus: PaymentStatus): Promise<void> {
    const all = await readAll();
    const idx = all.findIndex(d => d.id === id);
    if (idx < 0) return;
    const current = all[idx].paymentStatus ?? 'none';
    if (!isValidPaymentTransition(current, paymentStatus)) {
      console.warn(`DealStore: invalid payment transition ${current} → ${paymentStatus}`);
      return;
    }
    all[idx] = {
      ...all[idx],
      paymentStatus,
      escrowHeld: paymentStatus === 'held',
      updatedAt:  new Date().toISOString(),
    };
    await writeAll(all);
  },

  // Release escrow — shorthand for recordPayment(id, 'released')
  // Only valid when deal is Completed and funds are held.
  async releaseEscrow(id: string): Promise<void> {
    const all = await readAll();
    const idx = all.findIndex(d => d.id === id);
    if (idx < 0) return;
    const deal = all[idx];
    if (deal.status !== 'Completed') {
      console.warn('DealStore: escrow can only be released on a Completed deal');
      return;
    }
    await DealStore.recordPayment(id, 'released');
  },

  async clearAll(): Promise<void> {
    await AsyncStorage.removeItem(KEY);
  },
};
