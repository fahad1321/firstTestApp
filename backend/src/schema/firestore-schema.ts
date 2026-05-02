/**
 * backend/src/schema/firestore-schema.ts
 *
 * Canonical Firestore document shapes — single source of truth.
 * Import these types in both the Node.js backend and the mobile app.
 *
 * ── Collection tree ───────────────────────────────────────────────────────────
 *
 *  users/{userId}
 *  users/{userId}/sessions/{sessionId}
 *
 *  properties/{propertyId}
 *
 *  verifications/{userId}
 *  verifications/{userId}/documents/{docId}
 *
 *  subscriptions/{userId}          ← Stripe subscription state (backend-only write)
 *  payments/{paymentId}            ← Stripe payment events   (backend-only write)
 *
 *  messages/{messageId}
 *  conversations/{conversationId}
 *
 *  bookings/{bookingId}
 *  invoices/{invoiceId}
 *  deals/{dealId}
 *
 *  notifications/{userId}/items/{notifId}
 *
 *  adminSessions/{adminId}         ← server-issued JWT metadata
 *  auditLog/{logId}                ← immutable admin action log
 *
 *  exchangeRates/latest            ← refreshed by Cloud Function scheduler
 */

// ── Users ─────────────────────────────────────────────────────────────────────

export interface FSUser {
  id:                string;
  name:              string;
  phone:             string;
  email:             string;
  role:              'Buyer' | 'Owner' | 'Agent';
  status:            'pending' | 'active' | 'blocked';
  verificationLevel: 'basic' | 'advanced' | 'premium';
  isBlocked:         boolean;
  isPremium:         boolean;      // written ONLY by Stripe webhook — never by client
  countryCode:       string;
  countryName:       string;
  countryFlag:       string;
  city:              string;
  timezone:          string;
  preferredCurrency: string;
  preferredLanguage: string;
  fcmToken?:         string;       // Firebase Cloud Messaging device token
  stripeCustomerId?: string;       // set by backend on first checkout
  createdAt:         string;
  updatedAt:         string;
}

// ── Properties ────────────────────────────────────────────────────────────────

export interface FSProperty {
  id:          string;
  title:       string;
  description: string;
  category:    'buy' | 'rent' | 'commercial' | 'plots' | 'new';
  status:      'active' | 'pending' | 'rejected' | 'sold' | 'rented' | 'expired';
  isFeatured:  boolean;
  isVerified:  boolean;
  isUrgent:    boolean;
  location: {
    countryCode:  string;
    countryName:  string;
    flag:         string;
    city:         string;
    state:        string;
    area:         string;
    address:      string;
    postalCode:   string;
    timezone:     string;
    coordinates?: { lat: number; lng: number };
  };
  price: {
    amount:       number;
    currency:     string;
    displayPrice: string;
    priceUSD:     number;
  };
  beds:       number;
  baths:      number;
  sqft:       number;
  images:     string[];
  image:      string;
  ownerId:    string;
  agentId?:   string;
  views:      number;
  saves:      number;
  trustScore: number;
  createdAt:  string;
  updatedAt:  string;
  expiresAt:  string;             // createdAt + plan days (30/60/90)
  renewedAt?: string;
  autoRenew:  boolean;
}

// ── Verifications ─────────────────────────────────────────────────────────────

export type VerificationStepId     = 'phone' | 'email' | 'cnic' | 'premium';
export type VerificationStepStatus = 'locked' | 'pending' | 'reviewing' | 'completed' | 'rejected';

export interface FSVerificationStep {
  id:              VerificationStepId;
  status:          VerificationStepStatus;
  submittedAt?:    string;
  reviewedAt?:     string;
  reviewedBy?:     string;        // admin userId
  rejectedReason?: string;
  documentUrl?:    string;        // Cloudinary URL — never a local device URI
}

export interface FSVerification {
  userId:     string;
  steps:      FSVerificationStep[];
  trustLevel: 'basic' | 'advanced' | 'premium' | 'trusted';
  updatedAt:  string;
}

// ── Subscriptions (Stripe) ────────────────────────────────────────────────────

export interface FSSubscription {
  userId:             string;
  stripeCustomerId:   string;
  stripeSubId:        string;
  stripePriceId:      string;
  plan:               'monthly' | 'annual';
  status:             'active' | 'past_due' | 'canceled' | 'trialing' | 'incomplete';
  currentPeriodStart: string;
  currentPeriodEnd:   string;
  cancelAtPeriodEnd:  boolean;
  createdAt:          string;
  updatedAt:          string;
}

// ── Payments ──────────────────────────────────────────────────────────────────

export interface FSPayment {
  id:                    string;
  userId:                string;
  stripePaymentIntentId: string;
  stripeCustomerId:      string;
  amount:                number;   // cents
  currency:              string;
  status:                'succeeded' | 'failed' | 'refunded' | 'pending';
  plan:                  'monthly' | 'annual';
  receiptUrl?:           string;
  invoiceId?:            string;
  createdAt:             string;
}

// ── Messages & Conversations ──────────────────────────────────────────────────

export interface FSMessage {
  id:           string;
  senderId:     string;
  receiverId:   string;
  senderRole:   'user' | 'admin' | 'superadmin';
  senderName:   string;
  text:         string;
  status:       'sent' | 'delivered' | 'read' | 'deleted' | 'edited';
  isBroadcast:  boolean;
  originalText?: string;
  timestamp:    string;
}

export interface FSConversation {
  id:           string;
  participants: string[];
  lastMessage:  FSMessage | null;
  unreadCount:  number;
  updatedAt:    string;
}

// ── Bookings ──────────────────────────────────────────────────────────────────

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';

export interface FSBooking {
  id:            string;
  propertyId:    string;
  propertyTitle: string;
  buyerId:       string;
  buyerName:     string;
  buyerPhone:    string;
  agentId?:      string;
  ownerId:       string;
  scheduledAt:   string;          // ISO 8601 viewing date/time
  durationMins:  number;
  status:        BookingStatus;
  notes?:        string;
  cancelReason?: string;
  createdAt:     string;
  updatedAt:     string;
}

// ── Invoices ──────────────────────────────────────────────────────────────────

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'void';

export interface FSInvoice {
  id:               string;
  invoiceNumber:    string;        // "INV-2024-00042"
  userId:           string;
  userName:         string;
  userEmail:        string;
  plan:             'monthly' | 'annual';
  amount:           number;        // cents
  currency:         string;
  status:           InvoiceStatus;
  stripeInvoiceId?: string;
  lineItems: { description: string; amount: number; quantity: number }[];
  issuedAt:         string;
  dueAt:            string;
  paidAt?:          string;
  pdfUrl?:          string;
}

// ── Deals ─────────────────────────────────────────────────────────────────────

export interface FSDeal {
  id:            string;
  propertyId:    string;
  property:      string;
  buyerId:       string;
  buyer:         string;
  agentId:       string;
  agent:         string;
  amount:        string;
  amountUSD:     number;
  commission?:   string;
  status:        'Pending' | 'Active' | 'Completed' | 'Cancelled';
  paymentStatus: 'Unpaid' | 'Partial' | 'Paid';
  createdAt:     string;
  updatedAt:     string;
}

// ── Exchange Rates ────────────────────────────────────────────────────────────

export interface FSExchangeRates {
  base:      'USD';
  rates:     Record<string, number>;
  date:      string;
  updatedAt: string;
  source:    string;
}

// ── Audit Log (append-only) ───────────────────────────────────────────────────

export interface FSAuditLog {
  id:         string;
  adminId:    string;
  adminEmail: string;
  action:     string;
  targetId:   string;
  targetType: 'user' | 'property' | 'verification' | 'deal' | 'booking';
  metadata?:  Record<string, unknown>;
  ip?:        string;
  createdAt:  string;
}
