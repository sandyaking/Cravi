import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Callout, Chip, Screen, T, TopBar } from '@/components/ui';
import { C, R } from '@/constants/theme';
import type { LoggedItem } from '@/data/types';
import { rankDishes } from '@/lib/recommend';
import { useStore } from '@/state/store';
import { useRestaurant } from '@/lib/use-restaurant';

const QUICK_TAGS = ['Would order again', 'Too salty', 'Great value', 'Portion too small'];

export default function Rate() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const store = useStore();
  const { restaurant, loading } = useRestaurant(slug);
  const [stars, setStars] = useState<Record<string, number>>({});
  const [tags, setTags] = useState<Record<string, string[]>>({});
  const [learned, setLearned] = useState<string | null>(null);
  if (!restaurant) return loading ? null : <Redirect href="/" />;

  if (learned) {
    return (
      <Screen footer={<Button title="Back to home" onPress={() => router.navigate('/')} />}>
        <View style={styles.pad}>
          <View style={styles.doneIcon}>
            <Text style={{ color: '#FFFFFF', fontSize: 30, fontWeight: '700' }}>✓</Text>
          </View>
          <Text style={[T.h1, { marginTop: 24 }]}>Your picks just got smarter</Text>
          <Text style={[T.body, { marginTop: 8 }]}>{learned}</Text>
          <View style={{ marginTop: 24, gap: 12 }}>
            {store.userId ? (
              <Callout tone="good" title="Saved to your account" body="Your ratings follow you to any device you sign in on." />
            ) : (
              <>
                <Callout tone="neutral" title="Saved on this device only" body="Create a free account to keep your taste profile and meals everywhere." />
                <Button
                  title="Save to an account"
                  variant="secondary"
                  onPress={() => router.push({ pathname: '/sign-in', params: { next: '/history' } })}
                />
              </>
            )}
          </View>
        </View>
      </Screen>
    );
  }

  const tray = store.trays[restaurant.slug] ?? [];
  const dishes = tray.map((id) => restaurant.dishes.find((d) => d.id === id)).filter((d) => d !== undefined);
  // What we were recommending when they ordered, so we can measure how good the picks are.
  const ranked = rankDishes(restaurant, store.profile, store.history, { hidden: store.hidden[restaurant.slug] });
  const rankOf = (id: string) => {
    const i = ranked.findIndex((r) => r.dish.id === id);
    return i >= 0 ? i + 1 : null;
  };

  const save = () => {
    const items: LoggedItem[] = dishes.map((d) => {
      const rank = rankOf(d.id);
      return {
        dishId: d.id,
        name: d.name,
        cuisine: d.cuisine,
        flavors: d.flavors,
        price: d.price,
        recommended: !!store.profile && rank !== null && rank <= 4,
        rank,
        stars: stars[d.id] ?? null,
        tags: tags[d.id] ?? [],
      };
    });
    store.addVisit({
      id: `${Date.now()}`,
      restaurantSlug: restaurant.slug,
      restaurantName: restaurant.name,
      date: new Date().toISOString(),
      items,
    });
    store.clearTray(restaurant.slug);

    const best = [...items].filter((i) => i.stars).sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0))[0];
    if (!best) setLearned('Meal saved. Add stars next time so we can learn what you love.');
    else if ((best.stars ?? 0) >= 4)
      setLearned(`You gave ${best.name} ${best.stars} stars, so we'll look for more ${best.flavors.slice(0, 2).join(' and ')} dishes for you.`);
    else setLearned(`You rated ${best.name} ${best.stars} stars. We'll steer you toward different flavors next time.`);
  };

  return (
    <Screen header={<TopBar onBack={() => router.back()} />} footer={<Button title="Save my ratings" onPress={save} />}>
      <View style={styles.pad}>
        <Text style={T.h1}>How was it?</Text>
        <Text style={[T.small, { marginTop: 6, marginBottom: 16, fontSize: 14 }]}>
          Rate each dish. It takes 10 seconds and makes your next picks better.
        </Text>
        {dishes.length === 0 ? <Text style={T.body}>Add dishes to My order first.</Text> : null}
        <View style={{ gap: 12 }}>
          {dishes.map((d) => {
            const n = stars[d.id] ?? 0;
            const t = tags[d.id] ?? [];
            const rank = rankOf(d.id);
            return (
              <View key={d.id} style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={T.strong}>{d.name}</Text>
                  {store.profile && rank !== null && rank <= 4 ? <Badge label="Our pick" /> : null}
                </View>
                <View style={{ flexDirection: 'row', marginVertical: 8 }}>
                  {[1, 2, 3, 4, 5].map((k) => (
                    <Pressable
                      key={k}
                      accessibilityRole="button"
                      accessibilityLabel={`${k} star${k > 1 ? 's' : ''}`}
                      onPress={() => setStars({ ...stars, [d.id]: k })}
                      style={styles.star}>
                      <Text style={{ fontSize: 30, color: k <= n ? C.star : C.starEmpty }}>{k <= n ? '★' : '☆'}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {QUICK_TAGS.map((label) => (
                    <Chip
                      key={label}
                      label={label}
                      small
                      selected={t.includes(label)}
                      onPress={() => setTags({ ...tags, [d.id]: t.includes(label) ? t.filter((x) => x !== label) : [...t, label] })}
                    />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24 },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: 16 },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  doneIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', marginTop: 40 },
});
