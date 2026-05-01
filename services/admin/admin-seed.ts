/**
 * admin-seed.ts — DEV ONLY
 *
 * Seeds DealStore and ReviewStore with realistic test data so the admin
 * dashboard has something to display during development before real users
 * and transactions exist.
 *
 * HOW TO USE (development only):
 *   import { seedDevData } from '@/services/admin/admin-seed';
 *   await seedDevData();   // call once, e.g. from a dev settings button
 *
 * This file is NEVER imported by any screen or service automatically.
 * It must be called explicitly. Do not import it in production builds.
 */

import { DealStore } from '@/constants/deal-store';
import { ReviewStore } from '@/constants/review-store';
import { UserStore } from '@/constants/user-store';
import { PropertyStore } from '@/constants/property-store';

export async function seedDevData(): Promise<{ deals: number; reviews: number }> {
  const [users, properties] = await Promise.all([
    UserStore.getAllUsers(),
    PropertyStore.getAll(),
  ]);

  const agents     = users.filter(u => u.role === 'Agent');
  const buyers     = users.filter(u => u.role === 'Buyer' || u.role === 'Owner');
  const activeProps = properties.filter(p => p.status === 'active');

  if (agents.length === 0 || buyers.length === 0 || activeProps.length === 0) {
    console.warn('[admin-seed] Not enough real data to seed. Register users and approve properties first.');
    return { deals: 0, reviews: 0 };
  }

  // ── Seed deals ──────────────────────────────────────────────────────────────
  const existingDeals = await DealStore.getAll();
  let dealsCreated = 0;

  if (existingDeals.length === 0) {
    const STATUSES: Array<'Inquiry' | 'Visit' | 'Negotiation' | 'Completed'> =
      ['Inquiry', 'Visit', 'Negotiation', 'Completed'];

    const count = Math.min(activeProps.length, 8);
    for (let i = 0; i < count; i++) {
      const prop  = activeProps[i % activeProps.length];
      const agent = agents[i % agents.length];
      const buyer = buyers[i % buyers.length];

      const deal = await DealStore.create({
        propertyId: prop.id,
        property:   prop.title,
        buyerId:    buyer.id,
        buyer:      buyer.name,
        agentId:    agent.id,
        agent:      agent.name,
        amount:     prop.price.displayPrice,
        amountUSD:  prop.price.priceUSD,
        commission: 'N/A',
      });

      // Advance some deals through the pipeline
      const targetStatus = STATUSES[i % STATUSES.length];
      if (targetStatus !== 'Inquiry') {
        await DealStore.updateStatus(deal.id, targetStatus);
      }
      if (targetStatus === 'Completed') {
        // Estimate 3% commission
        const commissionUSD = Math.round(prop.price.priceUSD * 0.03);
        await DealStore.updateCommission(deal.id, `~$${commissionUSD.toLocaleString()}`);
      }
      dealsCreated++;
    }
  }

  // ── Seed reviews ─────────────────────────────────────────────────────────────
  // Only seed reviews for agents that have zero real reviews
  let reviewsCreated = 0;
  const SAMPLE_REVIEWS = [
    { rating: 5, text: 'Exceptional service! Found us our dream home within 2 weeks. Highly professional throughout.' },
    { rating: 5, text: 'Very professional and knowledgeable. Made the whole buying process stress-free.' },
    { rating: 4, text: 'Great experience overall. Guided us through every step. Minor delays but resolved quickly.' },
    { rating: 5, text: 'Outstanding agent. Negotiated a great price and handled all paperwork efficiently.' },
    { rating: 4, text: 'Responsive and honest. Would definitely recommend to anyone looking to buy or sell.' },
  ];

  for (const agent of agents) {
    const existing = await ReviewStore.getByAgent(agent.id);
    if (existing.length === 0 && buyers.length > 0) {
      const sample = SAMPLE_REVIEWS[agents.indexOf(agent) % SAMPLE_REVIEWS.length];
      const reviewer = buyers[agents.indexOf(agent) % buyers.length];
      await ReviewStore.add({
        agentId:      agent.id,
        reviewerId:   reviewer.id,
        reviewerName: reviewer.name,
        rating:       sample.rating,
        text:         sample.text,
        verified:     true,
      });
      reviewsCreated++;
    }
  }

  console.log(`[admin-seed] Seeded ${dealsCreated} deals, ${reviewsCreated} reviews.`);
  return { deals: dealsCreated, reviews: reviewsCreated };
}

export async function clearSeedData(): Promise<void> {
  await DealStore.clearAll();
  console.log('[admin-seed] Cleared all deals. Reviews are kept (use ReviewStore directly to clear).');
}
