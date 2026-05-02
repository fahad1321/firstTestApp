/**
 * services/deal-service.ts
 *
 * Business logic owner for deals/transactions.
 *
 * USE_MOCK = true  → DealStore (AsyncStorage, local prototype)
 * USE_MOCK = false → REST API  (production backend)
 *
 * AsyncStorage role: offline cache only.
 * All authoritative writes go through this service, never directly to DealStore.
 */

import { API_CONFIG, api, ok, err, type ApiResponse } from './api-client';
import { DealStore, type Deal, type DealStatus, type PaymentStatus } from '@/constants/deal-store';

export type { Deal, DealStatus, PaymentStatus };

export interface CreateDealInput {
  propertyId:  string;
  property:    string;
  buyerId:     string;
  buyer:       string;
  agentId:     string;
  agent:       string;
  amount:      string;
  amountUSD:   number;
  commission?: string;
}

export interface DealPage {
  items:      Deal[];
  hasMore:    boolean;
  nextCursor: string | null;
}

export const dealService = {

  // ── create ─────────────────────────────────────────────────────────────────
  async create(input: CreateDealInput): Promise<ApiResponse<Deal>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const deal = await DealStore.create(input);
        return ok(deal);
      }
      return await api.post<Deal>('/deals', input);
    } catch (e: any) {
      return err(e.message ?? 'Failed to create deal');
    }
  },

  // ── getAll (admin, non-paginated — kept for backward compat) ───────────────
  async getAll(): Promise<ApiResponse<Deal[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return ok(await DealStore.getAll());
      }
      return await api.get<Deal[]>('/admin/deals');
    } catch (e: any) {
      return err(e.message ?? 'Failed to load deals');
    }
  },

  // ── getPage (paginated — prefer this over getAll) ──────────────────────────
  async getPage(opts: {
    limit?:  number;
    before?: string;
    status?: DealStatus;
  } = {}): Promise<ApiResponse<DealPage>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const result = await DealStore.getPage(opts);
        return ok(result);
      }
      const params = new URLSearchParams();
      if (opts.limit)  params.set('limit',  String(opts.limit));
      if (opts.before) params.set('before', opts.before);
      if (opts.status) params.set('status', opts.status);
      return await api.get<DealPage>(`/deals?${params}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load deals');
    }
  },

  // ── getByBuyer ─────────────────────────────────────────────────────────────
  async getByBuyer(buyerId: string): Promise<ApiResponse<Deal[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return ok(await DealStore.getByBuyer(buyerId));
      }
      return await api.get<Deal[]>(`/deals?buyerId=${buyerId}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load deals');
    }
  },

  // ── getByAgent ─────────────────────────────────────────────────────────────
  async getByAgent(agentId: string): Promise<ApiResponse<Deal[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return ok(await DealStore.getByAgent(agentId));
      }
      return await api.get<Deal[]>(`/deals?agentId=${agentId}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load deals');
    }
  },

  // ── getCompletedCountForAgent ──────────────────────────────────────────────
  async getCompletedCountForAgent(agentId: string): Promise<number> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return DealStore.getCompletedCountForAgent(agentId);
      }
      const res = await api.get<{ count: number }>(`/deals/count?agentId=${agentId}&status=Completed`);
      return res.data?.count ?? 0;
    } catch {
      return 0;
    }
  },

  // ── updateStatus ───────────────────────────────────────────────────────────
  async updateStatus(id: string, status: DealStatus): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await DealStore.updateStatus(id, status);
        return ok(undefined);
      }
      return await api.patch<void>(`/deals/${id}/status`, { status });
    } catch (e: any) {
      return err(e.message ?? 'Failed to update deal status');
    }
  },

  // ── updateCommission ───────────────────────────────────────────────────────
  async updateCommission(id: string, commission: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await DealStore.updateCommission(id, commission);
        return ok(undefined);
      }
      return await api.patch<void>(`/deals/${id}/commission`, { commission });
    } catch (e: any) {
      return err(e.message ?? 'Failed to update commission');
    }
  },

  // ── remove ─────────────────────────────────────────────────────────────────
  async remove(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await DealStore.remove(id);
        return ok(undefined);
      }
      return await api.delete<void>(`/deals/${id}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to delete deal');
    }
  },

  // ── getTotalValueUSD ───────────────────────────────────────────────────────
  async getTotalValueUSD(): Promise<number> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return DealStore.getTotalValueUSD();
      }
      const res = await api.get<{ totalUSD: number }>('/deals/analytics/total-value');
      return res.data?.totalUSD ?? 0;
    } catch {
      return 0;
    }
  },
};
