import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { C, MAX_WIDTH } from '@/constants/theme';
import { useStore } from '@/state/store';
import { useRestaurant } from '@/lib/use-restaurant';

/**
 * QR landing page: a table QR code points at /r/<slug>?table=<n>.
 * Returning diners with a profile skip straight to their picks.
 */
export default function RestaurantLanding() {
  const { slug, table } = useLocalSearchParams<{ slug: string; table?: string }>();
  const { profile, hydrated } = useStore();
  const { restaurant, loading } = useRestaurant(slug);

  if (!hydrated) return null;
  if (!restaurant) return loading ? null : <Redirect href="/" />;
  if (profile) return <Redirect href={{ pathname: '/r/[slug]/menu', params: { slug: restaurant.slug } }} />;

  const menuHref = { pathname: '/r/[slug]/menu', params: { slug: restaurant.slug } } as const;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.hero}>
        <SafeAreaView edges={['top']} style={styles.heroInner}>
          <View style={styles.heroTop}>
            <Text style={styles.brand}>Cravi</Text>
            {table ? <Text style={styles.table}>Table {table}</Text> : null}
          </View>
          <View>
            <Text style={styles.tagline}>{restaurant.tagline}</Text>
            <Text style={styles.name}>{restaurant.name}</Text>
          </View>
        </SafeAreaView>
      </View>
      <SafeAreaView edges={['bottom']} style={styles.body}>
        <Text style={styles.h2}>Not sure what to order?</Text>
        <Text style={styles.p}>Answer 6 quick questions and we’ll pick the dishes here you’ll love most. It takes about a minute.</Text>
        <View style={{ flex: 1 }} />
        <Button
          title="Get my picks"
          onPress={() => router.push({ pathname: '/quiz', params: { next: `/r/${restaurant.slug}/menu` } })}
        />
        <Button title="Just browse the menu" variant="secondary" onPress={() => router.push(menuHref)} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: C.hero, minHeight: 300 },
  heroInner: { flex: 1, padding: 24, justifyContent: 'space-between', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  table: { color: '#FFFFFF', fontSize: 13, backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' },
  tagline: { color: C.heroSub, fontSize: 14, marginBottom: 8, marginTop: 80 },
  name: { color: '#FFFFFF', fontSize: 40, fontWeight: '700', letterSpacing: -0.6, lineHeight: 44 },
  body: { flex: 1, padding: 24, gap: 12, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  h2: { fontSize: 26, fontWeight: '700', color: C.ink, marginTop: 4 },
  p: { fontSize: 16, lineHeight: 24, color: C.muted },
});
