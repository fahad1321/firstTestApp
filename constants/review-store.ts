import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface Review {
  id:          string;
  agentId:     string;   // ID of the user being reviewed
  reviewerId:  string;   // ID of the user leaving the review
  reviewerName: string;
  initials:    string;
  avatarColor: string;
  rating:      number;   // 1–5
  text:        string;
  date:        string;   // ISO timestamp
  verified:    boolean;  // true if reviewer completed a deal with this agent
}

// ─── Storage ──────────────────────────────────────────────────────────────────
const KEY = 'app_reviews';

const AVATAR_COLORS = [
  '#0A84FF', '#10B981', '#8B5CF6',
  '#F59E0B', '#EF4444', '#06B6D4',
];

function makeId(): string {
  return 'rev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function getInitials(name: string): string {
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function pickColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

async function readAll(): Promise<Review[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function writeAll(reviews: Review[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(reviews));
}

// ─── ReviewStore ──────────────────────────────────────────────────────────────
export const ReviewStore = {

  // Get all real reviews for a specific agent — never falls back to fake data
  async getByAgent(agentId: string): Promise<Review[]> {
    const all = await readAll();
    return all
      .filter(r => r.agentId === agentId)
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  // Add a new review
  async add(data: {
    agentId:      string;
    reviewerId:   string;
    reviewerName: string;
    rating:       number;
    text:         string;
    verified?:    boolean;
  }): Promise<Review> {
    const review: Review = {
      id:           makeId(),
      agentId:      data.agentId,
      reviewerId:   data.reviewerId,
      reviewerName: data.reviewerName,
      initials:     getInitials(data.reviewerName),
      avatarColor:  pickColor(data.reviewerName),
      rating:       Math.min(5, Math.max(1, data.rating)),
      text:         data.text.trim(),
      date:         new Date().toISOString(),
      verified:     data.verified ?? false,
    };
    const all = await readAll();
    all.unshift(review);
    await writeAll(all);
    return review;
  },

  // Compute average rating — returns 0 when no reviews exist
  async getAverageRating(agentId: string): Promise<number> {
    const reviews = await ReviewStore.getByAgent(agentId);
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((s, r) => s + r.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  },

  // Format relative date
  formatDate(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 86400000)  return 'Today';
    if (diff < 172800000) return 'Yesterday';
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} days ago`;
    if (diff < 2592000000) return `${Math.floor(diff / 604800000)} week${Math.floor(diff / 604800000) > 1 ? 's' : ''} ago`;
    return new Date(iso).toLocaleDateString([], { month: 'short', year: 'numeric' });
  },
};
