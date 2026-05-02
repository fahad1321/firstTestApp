/**
 * components/ui/hero-section.tsx
 *
 * Dark-gradient hero banner used on auth and feature screens.
 * Consolidates the duplicated gradient + icon circle + title + subtitle
 * pattern found in login.tsx, signup.tsx, premium.tsx, and verification.tsx.
 *
 * Props:
 *   icon        — emoji displayed in the gradient circle
 *   title       — large bold headline (supports '\n' for line breaks)
 *   subtitle    — smaller supporting text below the title
 *   badge       — optional small ALL-CAPS label above the title
 *   highlight   — optional word/phrase in the subtitle to colour with accentColor
 *   accentColor — gradient and highlight colour (defaults to primary blue)
 *   gradientColors — override the background gradient
 *   children    — rendered below the subtitle (e.g. trust pills, stat row)
 */

import { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing } from '@/constants/colors';

interface HeroSectionProps {
  icon:            string;
  title:           string;
  subtitle?:       string;
  badge?:          string;
  /** Substring of subtitle to render in accentColor. */
  highlight?:      string;
  accentColor?:    string;
  gradientColors?: [string, string, ...string[]];
  style?:          ViewStyle;
  children?:       ReactNode;
}

export function HeroSection({
  icon,
  title,
  subtitle,
  badge,
  highlight,
  accentColor = Colors.primary,
  gradientColors = ['#0F172A', '#1E293B'],
  style,
  children,
}: HeroSectionProps) {
  // Split subtitle around the highlight phrase so we can colour it inline
  const subtitleParts = subtitle && highlight
    ? subtitle.split(highlight)
    : null;

  return (
    <LinearGradient colors={gradientColors} style={[styles.hero, style]}>
      {/* Decorative blobs */}
      <View style={[styles.blob1, { backgroundColor: accentColor + '0D' }]} />
      <View style={styles.blob2} />

      <View style={styles.content}>
        {/* Icon circle */}
        <LinearGradient
          colors={[accentColor, accentColor + 'CC']}
          style={styles.iconCircle}>
          <Text style={styles.iconText}>{icon}</Text>
        </LinearGradient>

        {/* Badge */}
        {badge ? (
          <Text style={[styles.badge, { color: accentColor }]}>{badge.toUpperCase()}</Text>
        ) : null}

        {/* Title */}
        <Text style={styles.title}>{title}</Text>

        {/* Subtitle with optional highlight */}
        {subtitle ? (
          <Text style={styles.subtitle}>
            {subtitleParts ? (
              <>
                {subtitleParts[0]}
                <Text style={[styles.highlight, { color: accentColor }]}>{highlight}</Text>
                {subtitleParts[1]}
              </>
            ) : subtitle}
          </Text>
        ) : null}

        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    position: 'relative',
    overflow: 'hidden',
  },
  blob1: {
    position: 'absolute',
    width: 200, height: 200, borderRadius: 100,
    top: -50, right: -40,
  },
  blob2: {
    position: 'absolute',
    width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(139,92,246,0.06)',
    bottom: -30, left: -30,
  },
  content: { alignItems: 'center', gap: 8 },
  iconCircle: {
    width: 76, height: 76, borderRadius: 38,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  iconText:  { fontSize: 36 },
  badge: {
    fontSize: 11, fontWeight: '900',
    letterSpacing: 1.5,
    opacity: 0.8,
  },
  title: {
    fontSize: 24, fontWeight: '900', color: '#fff',
    textAlign: 'center', lineHeight: 32,
  },
  subtitle: {
    fontSize: 14, color: 'rgba(255,255,255,0.55)',
    textAlign: 'center', lineHeight: 22,
  },
  highlight: { fontWeight: '800' },
});
