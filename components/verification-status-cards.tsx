import { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Spacing } from '@/constants/colors';
import { VerificationStore, type VerificationState, type VerificationStep } from '@/constants/verification-store';

const { width } = Dimensions.get('window');

// Format ISO timestamp → 'MMM YYYY' (e.g. 'Jun 2025')
// Handles legacy year-only strings and null/undefined safely
function formatVerifiedDate(doneDate?: string): string {
  if (!doneDate) return '';
  // Legacy: plain 4-digit year stored before this fix
  if (/^\d{4}$/.test(doneDate)) {
    return doneDate;
  }
  try {
    return new Date(doneDate).toLocaleDateString([], { month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────
type CardStatus = 'completed' | 'pending' | 'locked' | 'reviewing' | 'rejected';

interface VerificationCardProps {
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle: string;
  status: CardStatus;
  statusLabel: string;
  ctaLabel?: string;
  onCta?: () => void;
  locked?: boolean;
  gradient?: [string, string];
  doneDate?: string;
  rejectedReason?: string;
}

// ─── Status badge config ──────────────────────────────────────────────────────
const STATUS_CONFIG: Record<CardStatus, { bg: string; text: string; dot: string }> = {
  completed: { bg: '#D1FAE5', text: '#059669', dot: '#10B981' },
  pending:   { bg: '#FEF3C7', text: '#D97706', dot: '#F59E0B' },
  reviewing: { bg: '#EFF6FF', text: '#1D4ED8', dot: '#0A84FF' },
  rejected:  { bg: '#FEF2F2', text: '#DC2626', dot: '#EF4444' },
  locked:    { bg: '#F1F5F9', text: '#94A3B8', dot: '#CBD5E1' },
};

// ─── Single Card ──────────────────────────────────────────────────────────────
function VerificationCard({
  icon, iconBg, iconColor, title, subtitle,
  status, statusLabel, ctaLabel, onCta, locked = false, gradient, doneDate, rejectedReason,
}: VerificationCardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const cfg = STATUS_CONFIG[status];

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97, tension: 300, friction: 10, useNativeDriver: true,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1, tension: 300, friction: 10, useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={[styles.card, locked && styles.cardLocked, { transform: [{ scale: scaleAnim }] }]}>
      {/* Completed card gets a green gradient top bar */}
      {status === 'completed' && (
        <LinearGradient
          colors={gradient ?? ['#10B981', '#059669']}
          style={styles.cardTopBar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        />
      )}

      {/* Pending card gets a blue top bar */}
      {status === 'pending' && (
        <LinearGradient
          colors={['#0A84FF', '#0060CC']}
          style={styles.cardTopBar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        />
      )}

      {/* Reviewing card gets an indigo top bar */}
      {status === 'reviewing' && (
        <LinearGradient
          colors={['#6366F1', '#4F46E5']}
          style={styles.cardTopBar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        />
      )}

      {/* Rejected card gets a red top bar */}
      {status === 'rejected' && (
        <LinearGradient
          colors={['#EF4444', '#DC2626']}
          style={styles.cardTopBar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        />
      )}

      <View style={styles.cardBody}>
        {/* Left: icon + info */}
        <View style={styles.cardLeft}>
          {/* Icon circle */}
          <View style={[styles.iconCircle, { backgroundColor: iconBg }, locked && styles.iconCircleLocked]}>
            <Text style={[styles.iconText, locked && styles.iconTextLocked]}>{icon}</Text>
          </View>

          {/* Text */}
          <View style={styles.cardText}>
            <Text style={[styles.cardTitle, locked && styles.cardTitleLocked]}>{title}</Text>
            <Text style={[styles.cardSubtitle, locked && styles.cardSubtitleLocked]}>{subtitle}</Text>
          </View>
        </View>

        {/* Right: status badge */}
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: cfg.dot }]} />
          <Text style={[styles.statusText, { color: cfg.text }]}>{statusLabel}</Text>
        </View>
      </View>

      {/* Divider */}
      {(status === 'completed' || status === 'reviewing' || status === 'rejected' || ctaLabel) && (
        <View style={styles.cardDivider} />
      )}

      {/* Completed footer */}
      {status === 'completed' && (
        <View style={styles.completedFooter}>
          <View style={styles.completedCheck}>
            <Text style={styles.completedCheckIcon}>✓</Text>
          </View>
          <Text style={styles.completedFooterText}>Verified successfully</Text>
          {doneDate ? <Text style={styles.completedDate}>{formatVerifiedDate(doneDate)}</Text> : null}
        </View>
      )}

      {/* Reviewing footer */}
      {status === 'reviewing' && (
        <View style={styles.reviewingFooter}>
          <Text style={styles.reviewingIcon}>🕒</Text>
          <Text style={styles.reviewingText}>Document submitted — awaiting admin review</Text>
        </View>
      )}

      {/* Rejected footer + re-upload CTA */}
      {status === 'rejected' && (
        <View style={styles.rejectedFooter}>
          <Text style={styles.rejectedIcon}>⚠️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rejectedText}>Document rejected</Text>
            {rejectedReason ? <Text style={styles.rejectedReason}>{rejectedReason}</Text> : null}
          </View>
        </View>
      )}

      {/* CTA button — shown for pending/rejected (not reviewing/completed) */}
      {ctaLabel && status !== 'completed' && status !== 'reviewing' && (
        <View style={styles.ctaRow}>
          {(status === 'pending' || status === 'rejected') ? (
            <TouchableOpacity
              style={[styles.ctaBtnPrimary, status === 'rejected' && styles.ctaBtnRejected]}
              onPress={onCta}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              activeOpacity={0.88}>
              <LinearGradient
                colors={status === 'rejected' ? ['#EF4444', '#DC2626'] : ['#1D4ED8', '#0A84FF']}
                style={styles.ctaBtnGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}>
                <Text style={styles.ctaBtnIcon}>{status === 'rejected' ? '🔄' : '📤'}</Text>
                <Text style={styles.ctaBtnTextPrimary}>
                  {status === 'rejected' ? 'Re-upload Document' : ctaLabel}
                </Text>
                <View style={styles.ctaBtnArrow}>
                  <Text style={styles.ctaBtnArrowText}>→</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.ctaBtnLocked}
              disabled
              activeOpacity={0.6}>
              <Text style={styles.ctaBtnIcon}>🔒</Text>
              <Text style={styles.ctaBtnTextLocked}>{ctaLabel}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Locked overlay */}
      {locked && <View style={styles.lockedOverlay} />}
    </Animated.View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
interface VerificationStatusCardsProps {
  onUploadDocuments?: () => void;
  onApplyNow?: () => void;
  userId?: string;
}

export function VerificationStatusCards({
  onUploadDocuments,
  onApplyNow,
  userId,
}: VerificationStatusCardsProps) {
  const [state, setState] = useState<VerificationState | null>(null);

  useEffect(() => {
    VerificationStore.get(userId).then(setState);
  }, [userId]);

  if (!state) return null;

  const { steps } = state;

  const getCtaLabel = (step: VerificationStep) => {
    if (step.id === 'cnic')    return 'Upload Documents';
    if (step.id === 'premium') return 'Apply Now';
    return undefined;
  };

  const getCtaHandler = (step: VerificationStep) => {
    if (step.id === 'cnic')    return onUploadDocuments;
    if (step.id === 'premium') return onApplyNow;
    return undefined;
  };

  return (
    <View style={styles.container}>
      {/* Cards — rendered from store data, no hardcoding */}
      {steps.map((step, i) => (
        <View key={step.id}>
          <VerificationCard
            icon={
              step.status === 'completed' ? '✓'
              : step.status === 'reviewing' ? '🕒'
              : step.status === 'rejected'  ? '⚠️'
              : step.id === 'cnic'    ? '📄'
              : step.id === 'premium' ? '⭐'
              : '📱'
            }
            iconBg={
              step.status === 'completed' ? '#D1FAE5'
              : step.status === 'reviewing' ? '#EEF2FF'
              : step.status === 'rejected'  ? '#FEF2F2'
              : step.id === 'premium'     ? '#FEF3C7'
              : '#E6F4FE'
            }
            iconColor={
              step.status === 'completed' ? '#10B981'
              : step.status === 'reviewing' ? '#4F46E5'
              : step.status === 'rejected'  ? '#DC2626'
              : step.id === 'premium'     ? '#D97706'
              : Colors.primary
            }
            title={step.label}
            subtitle={
              step.id === 'phone'   ? 'Phone number confirmed'
              : step.id === 'email'   ? 'Email address confirmed'
              : step.id === 'cnic'    ? 'Upload your government-issued ID'
              : 'Manual review by PropDeal team'
            }
            status={step.status as CardStatus}
            statusLabel={step.sublabel}
            ctaLabel={getCtaLabel(step)}
            onCta={getCtaHandler(step)}
            locked={step.status === 'locked'}
            gradient={step.status === 'completed' ? ['#10B981', '#059669'] : undefined}
            doneDate={step.doneDate}
            rejectedReason={step.rejectedReason}
          />
          {/* Connector between cards */}
          {i < steps.length - 1 && (
            <View style={styles.connector}>
              <View style={styles.connectorLine} />
              <View style={[styles.connectorDot, {
                backgroundColor: step.status === 'completed' ? Colors.primary : Colors.border,
              }]} />
              <View style={styles.connectorLine} />
            </View>
          )}
        </View>
      ))}

      {/* Trust message */}
      <View style={styles.trustMsg}>
        <Text style={styles.trustMsgIcon}>🔒</Text>
        <Text style={styles.trustMsgText}>
          Your documents are encrypted with 256-bit SSL
        </Text>
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
  },

  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
  },
  cardLocked: {
    borderColor: Colors.borderLight,
    backgroundColor: '#FAFAFA',
    elevation: 1,
    opacity: 0.85,
  },

  // Top bar
  cardTopBar: { height: 4, width: '100%' },

  // Card body
  cardBody: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md, gap: 12,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },

  // Icon
  iconCircle: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  iconCircleLocked: { backgroundColor: Colors.borderLight },
  iconText: { fontSize: 24 },
  iconTextLocked: { opacity: 0.5 },

  // Text
  cardText: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 2 },
  cardTitleLocked: { color: Colors.textSub },
  cardSubtitle: { fontSize: 12, color: Colors.textSub, lineHeight: 17 },
  cardSubtitleLocked: { color: Colors.textLight },

  // Status badge
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: Radius.full, flexShrink: 0,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },

  // Divider
  cardDivider: { height: 1, backgroundColor: Colors.borderLight, marginHorizontal: Spacing.md },

  // Completed footer
  completedFooter: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: Spacing.md, paddingTop: 12,
  },
  completedCheck: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: Colors.secondary,
    alignItems: 'center', justifyContent: 'center',
  },
  completedCheckIcon: { fontSize: 12, color: '#fff', fontWeight: '900' },
  completedFooterText: { flex: 1, fontSize: 12, color: Colors.secondary, fontWeight: '600' },
  completedDate: { fontSize: 11, color: Colors.textLight },

  // Reviewing footer
  reviewingFooter: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: Spacing.md, paddingTop: 12,
  },
  reviewingIcon: { fontSize: 14 },
  reviewingText: { flex: 1, fontSize: 12, color: '#4F46E5', fontWeight: '600' },

  // Rejected footer
  rejectedFooter: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: Spacing.md, paddingTop: 12,
  },
  rejectedIcon: { fontSize: 14 },
  rejectedText: { fontSize: 12, color: '#DC2626', fontWeight: '700' },
  rejectedReason: { fontSize: 11, color: '#EF4444', marginTop: 2 },

  // Rejected CTA variant
  ctaBtnPrimary: { borderRadius: Radius.lg, overflow: 'hidden' },
  ctaBtnRejected: { borderRadius: Radius.lg, overflow: 'hidden' },

  // CTA row
  ctaRow: { padding: Spacing.md, paddingTop: 12 },
  ctaBtnGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 13, paddingHorizontal: Spacing.md, gap: 8,
  },
  ctaBtnIcon: { fontSize: 16 },
  ctaBtnTextPrimary: { fontSize: 14, fontWeight: '700', color: '#fff', flex: 1, textAlign: 'center' },
  ctaBtnArrow: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  ctaBtnArrowText: { color: '#fff', fontSize: 14, fontWeight: '800' },

  // Locked CTA
  ctaBtnLocked: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: Colors.borderLight,
    borderRadius: Radius.lg, paddingVertical: 12,
  },
  ctaBtnTextLocked: { fontSize: 14, fontWeight: '600', color: Colors.textLight },

  // Locked overlay
  lockedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(248,250,252,0.35)',
    borderRadius: Radius.xl,
  },

  // Connector
  connector: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 36, marginVertical: 2,
  },
  connectorLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  connectorDot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 6 },

  // Trust message
  trustMsg: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.borderLight, borderRadius: Radius.lg,
    padding: 12, marginTop: Spacing.md,
  },
  trustMsgIcon: { fontSize: 14 },
  trustMsgText: { flex: 1, fontSize: 11, color: Colors.textSub, fontWeight: '500' },
});
