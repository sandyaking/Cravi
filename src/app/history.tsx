import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Screen, T, TopBar } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { useStore } from '@/state/store';

export default function History() {
  const { visits } = useStore();
  const rated = visits.flatMap((v) => v.items).filter((i) => i.stars);
  const recommended = rated.filter((i) => i.recommended);
  const avg = (xs: { stars: number | null }[]) => (xs.length ? (xs.reduce((s, x) => s + (x.stars ?? 0), 0) / xs.length).toFixed(1) : '–');

  return (
    <Screen header={<TopBar onBack={() => router.back()} title="My food" />}>
      <View style={styles.pad}>
        {visits.length === 0 ? (
          <Text style={T.body}>No meals yet. After you eat, rate your dishes and they’ll show up here.</Text>
        ) : (
          <View style={styles.stats}>
            <Text style={T.small}>
              {rated.length} dishes rated · average {avg(rated)}★ · our picks average {avg(recommended)}★
            </Text>
          </View>
        )}
        {visits.map((v) => (
          <View key={v.id} style={styles.card}>
            <Text style={T.strong}>{v.restaurantName}</Text>
            <Text style={[T.small, { marginBottom: 8 }]}>{new Date(v.date).toLocaleDateString()}</Text>
            {v.items.map((i) => (
              <View key={i.dishId} style={styles.row}>
                <Text style={{ flex: 1, fontSize: 15, color: C.ink }}>{i.name}</Text>
                <Text style={{ color: C.star, fontSize: 15 }}>{i.stars ? '★'.repeat(i.stars) : ''}</Text>
                <Text style={[T.small, { width: 64, textAlign: 'right' }]}>{i.stars ? '' : 'Not rated'}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24, gap: 12 },
  stats: { backgroundColor: C.accentTint, borderRadius: R.md, padding: 14 },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: 8 },
});
