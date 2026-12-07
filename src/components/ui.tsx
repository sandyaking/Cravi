import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, MAX_WIDTH, R } from '@/constants/theme';

export function Screen({
  children,
  footer,
  header,
  scroll = true,
  bg = C.bg,
}: {
  children: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
  scroll?: boolean;
  bg?: string;
}) {
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['top', 'bottom']}>
      <View style={styles.column}>
        {header}
        {scroll ? (
          <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={styles.flex}>{children}</View>
        )}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  );
}

export function TopBar({ onBack, title, right }: { onBack?: () => void; title?: string; right?: ReactNode }) {
  return (
    <View style={styles.topBar}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.iconBtn} hitSlop={8}>
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
      ) : (
        <View style={styles.iconBtn} />
      )}
      <Text style={styles.topTitle} numberOfLines={1}>
        {title ?? ''}
      </Text>
      <View style={styles.topRight}>{right}</View>
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.btn, styles[variant], pressed && { opacity: 0.85 }, style]}>
      <Text style={[styles.btnText, variant === 'primary' && { color: '#FFFFFF' }, variant === 'ghost' && { color: C.accent }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  small,
  full,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  small?: boolean;
  full?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[
        styles.chip,
        small && styles.chipSmall,
        full && { width: '100%' },
        selected ? { backgroundColor: C.accent, borderColor: C.accent } : { backgroundColor: C.card, borderColor: C.lineStrong },
      ]}>
      <Text style={[styles.chipText, small && { fontSize: 13 }, { color: selected ? '#FFFFFF' : C.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'accent' }: { label: string; tone?: 'accent' | 'solid' }) {
  return (
    <View style={[styles.badge, tone === 'solid' ? { backgroundColor: C.accent } : { backgroundColor: C.accentTint }]}>
      <Text style={[styles.badgeText, { color: tone === 'solid' ? '#FFFFFF' : C.accent }]}>{label}</Text>
    </View>
  );
}

export function Callout({ title, body, tone }: { title?: string; body: string; tone: 'good' | 'warn' | 'neutral' }) {
  const bg = tone === 'good' ? C.accentTint : tone === 'warn' ? C.warnBg : C.neutralBg;
  const fg = tone === 'good' ? C.accentInk : tone === 'warn' ? C.warnInk : '#3D3A35';
  return (
    <View style={[styles.callout, { backgroundColor: bg }]}>
      {title ? <Text style={[styles.calloutTitle, { color: fg }]}>{title}</Text> : null}
      <Text style={[styles.calloutBody, { color: fg }]}>{body}</Text>
    </View>
  );
}

/** Coloured block that stands in for a dish photo until real photos exist. */
export function DishSwatch({ tint, size, height, radius = R.sm }: { tint: string; size?: number; height?: number; radius?: number }) {
  return (
    <View
      style={{ backgroundColor: tint, width: size ?? '100%', height: height ?? size, borderRadius: radius, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: '#8A8172', opacity: 0.6 }} />
    </View>
  );
}

export const T = StyleSheet.create({
  h1: { fontSize: 30, fontWeight: '700', color: C.ink, letterSpacing: -0.4 },
  h2: { fontSize: 24, fontWeight: '700', color: C.ink, letterSpacing: -0.3 },
  h3: { fontSize: 18, fontWeight: '700', color: C.ink },
  body: { fontSize: 16, lineHeight: 23, color: C.muted },
  small: { fontSize: 13, lineHeight: 18, color: C.muted },
  strong: { fontSize: 16, fontWeight: '600', color: C.ink },
  eyebrow: { fontSize: 13, fontWeight: '600', color: C.accent },
});

const styles = StyleSheet.create({
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  flex: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16, gap: 10 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, minHeight: 52 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backGlyph: { fontSize: 34, lineHeight: 36, color: C.ink, marginTop: -4 },
  topTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: C.ink },
  topRight: { minWidth: 44, alignItems: 'flex-end', paddingRight: 8 },
  btn: { minHeight: 52, borderRadius: R.md, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: C.accent },
  secondary: { backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong },
  ghost: { backgroundColor: 'transparent', minHeight: 44 },
  btnText: { fontSize: 16, fontWeight: '600', color: C.ink },
  chip: { minHeight: 44, borderRadius: R.pill, paddingHorizontal: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  chipSmall: { minHeight: 36, paddingHorizontal: 12 },
  chipText: { fontSize: 15, fontWeight: '500' },
  badge: { borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  callout: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 },
  calloutTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  calloutBody: { fontSize: 14, lineHeight: 20 },
});
