/**
 * services/review-service.ts
 *
 * Business logic owner for agent reviews.
 *
 * USE_MOCK = true  → ReviewStore (AsyncStorage, local prototype)
 * USE_MOCK = false → REST API  (production backend)
 *
 * AsyncStorage role: offline cache only.
 */

import { API_CONFIG, api, ok, err, type ApiResponse } from './api-client';
import { ReviewStore, type Review } from '@/constants/review-store';

export type { Review };

export interface AddReviewInput {
  agentId:      string;
  reviewerId:   string;
  reviewerName: string;
  rating:       number;
  text:         string;
  verified?:    boolean;
}

export interface ReviewPage {
  items:      Review[];
  hasMore:    boolean;
  nextCursor: string | null;
}

export const reviewService = {

  // ── getByAgent ─────────────────────────────────────────────────────────────
  async getByAgent(agentId: string): Promise<ApiResponse<Review[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return ok(await ReviewStore.getByAgent(agentId));
      }
      return await api.get<Review[]>(`/reviews?agentId=${agentId}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load reviews');
    }
  },

  // ── getByAgentPage (paginated) ─────────────────────────────────────────────
  async getByAgentPage(agentId: string, opts: {
    limit?:  number;
    before?: string;
  } = {}): Promise<ApiResponse<ReviewPage>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const { limit = 20, before } = opts;
        let items = await ReviewStore.getByAgent(agentId);
        if (before) items = items.filter(r => r.date < before);
        const page       = items.slice(0, limit);
        const hasMore    = items.length > limit;
        const nextCursor = hasMore ? page[page.length - 1].date : null;
        return ok({ items: page, hasMore, nextCursor });
      }
      const params = new URLSearchParams({ agentId });
      if (opts.limit)  params.set('limit',  String(opts.limit));
      if (opts.before) params.set('before', opts.before);
      return await api.get<ReviewPage>(`/reviews/page?${params}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load reviews');
    }
  },

  // ── add ────────────────────────────────────────────────────────────────────
  async add(input: AddReviewInput): Promise<ApiResponse<Review>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const review = await ReviewStore.add(input);
        return ok(review);
      }
      return await api.post<Review>('/reviews', input);
    } catch (e: any) {
      return err(e.message ?? 'Failed to submit review');
    }
  },

  // ── getAverageRating ───────────────────────────────────────────────────────
  async getAverageRating(agentId: string): Promise<number> {
    try {
      if (API_CONFIG.USE_MOCK) {
        return ReviewStore.getAverageRating(agentId);
      }
      const res = await api.get<{ average: number }>(`/reviews/average?agentId=${agentId}`);
      return res.data?.average ?? 0;
    } catch {
      return 0;
    }
  },

  // ── formatDate (pure utility — no network call) ────────────────────────────
  formatDate: ReviewStore.formatDate,
};
