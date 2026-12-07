import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, DishSwatch, Screen, T, TopBar } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { money } from '@/lib/recommend';
import { useStore } from '@/state/store';
import { useRestaurant } from '@/lib/use-restaurant';

export default function Order() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const store = useStore();
  const { restaurant, loading } = useRestaurant(slug);
  if (!restaurant) return loading ? null : <Redirect href="/" />;

  const dishes = (store.trays[restaurant.slug] ?? [])
    .map((id) => restaurant.dishes.find((d) => d.id === id))
    .filter((d) => d !== undefined);
  const total = dishes.reduce((sum, d) => sum + d.price, 0);
  const toMenu = () => router.navigate({ pathname: '/r/[slug]/menu', params: { slug: restaurant.slug } });

  return (
    <Screen
      header={<TopBar onBack={toMenu} />}
      footer={
        <>
          <Button
            title="Done eating? Rate your meal"
            onPress={() => router.push({ pathname: '/r/[slug]/rate', params: { slug: restaurant.slug } })}
          />
          <Button title="Add more dishes" variant="secondary" onPress={toMenu} />
        </>
      }>
      <View style={styles.pad}>
        <Text style={T.h1}>My order</Text>
        <Text style={[T.small, { marginTop: 6, marginBottom: 16, fontSize: 14 }]}>
          Show this screen to your server. Nothing is sent to the kitchen; it just saves what you had so you can rate it.
        </Text>
        <View style={styles.card}>
          {dishes.length === 0 ? <Text style={[T.body, { paddingVertical: 16 }]}>Nothing added yet.</Text> : null}
          {dishes.map((d) => (
            <View key={d.id} style={styles.row}>
              <DishSwatch tint={d.tint} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={T.strong}>{d.name}</Text>
                <Text style={T.small}>{money(d.price)}</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => store.toggleTray(restaurant.slug, d.id)} style={styles.remove}>
                <Text style={{ color: C.muted, fontWeight: '500' }}>Remove</Text>
              </Pressable>
            </View>
          ))}
          <View style={styles.total}>
            <Text style={T.strong}>Estimated total</Text>
            <Text style={T.strong}>{money(total)}</Text>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24 },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EFEBE4' },
  remove: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  total: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 },
});
