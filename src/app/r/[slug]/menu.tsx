import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge, Button, Chip, DishSwatch, T } from '@/components/ui';
import { C, MAX_WIDTH, R } from '@/constants/theme';
import { MOODS, dietTags, dislikeHit, hardConflict, money, rankDishes, type Mood } from '@/lib/recommend';
import { useStore } from '@/state/store';
import { useRestaurant } from '@/lib/use-restaurant';

export default function Menu() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const store = useStore();
  const { restaurant, loading } = useRestaurant(slug);
  const [mood, setMood] = useState<Mood | null>(null);

  const ranked = useMemo(
    () => (restaurant ? rankDishes(restaurant, store.profile, store.history, { mood, hidden: store.hidden[restaurant.slug] }) : []),
    [restaurant, store.profile, store.history, store.hidden, mood],
  );

  if (!restaurant) return loading ? null : <Redirect href="/" />;

  const top = ranked.slice(0, 4);
  const topIds = top.map((r) => r.dish.id);
  const tray = store.trays[restaurant.slug] ?? [];
  const trayTotal = tray.reduce((sum, id) => sum + (restaurant.dishes.find((d) => d.id === id)?.price ?? 0), 0);
  const personal = !!store.profile;
  const diet = store.profile?.diet ?? [];
  const dislikes = store.profile?.dislikes ?? [];
  const openDish = (id: string) => router.push({ pathname: '/r/[slug]/dish/[id]', params: { slug: restaurant.slug, id } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
      <View style={styles.column}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Home" onPress={() => router.navigate('/')} hitSlop={8}>
            <Text style={styles.back}>‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{restaurant.name}</Text>
            <Text style={T.small}>{restaurant.tagline}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          <View style={styles.pad}>
            <Text style={T.h2}>{personal ? 'Picked for you' : 'Popular here'}</Text>
            <Text style={[T.small, { marginTop: 4, fontSize: 14 }]}>
              {personal
                ? mood
                  ? `Re-ranked for "${mood}". Tap a dish for details.`
                  : 'Based on your taste profile. Tap a dish for details.'
                : `Most ordered dishes at ${restaurant.name}.`}
            </Text>
            {!personal ? (
              <Button
                title="Take the 1-minute quiz for personal picks"
                variant="ghost"
                style={{ alignItems: 'flex-start', paddingHorizontal: 0 }}
                onPress={() => router.push({ pathname: '/quiz', params: { next: `/r/${restaurant.slug}/menu` } })}
              />
            ) : null}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {top.map((r) => (
              <Pressable key={r.dish.id} accessibilityRole="button" onPress={() => openDish(r.dish.id)} style={styles.pickCard}>
                <View>
                  <DishSwatch tint={r.dish.tint} height={110} radius={0} />
                  <View style={styles.matchPill}>
                    <Badge label={personal ? `${r.match}% match` : 'Popular'} tone="solid" />
                  </View>
                </View>
                <View style={{ padding: 14, gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[T.strong, { flex: 1 }]}>{r.dish.name}</Text>
                    <Text style={T.small}>{money(r.dish.price)}</Text>
                  </View>
                  <Text style={{ fontSize: 13, lineHeight: 18, color: C.accent }}>{r.reason}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moods}>
            {MOODS.map((m) => (
              <Chip key={m} label={m} small selected={mood === m} onPress={() => setMood(mood === m ? null : m)} />
            ))}
          </ScrollView>

          {restaurant.sections.map((section) => (
            <View key={section} style={[styles.pad, { marginTop: 24 }]}>
              <Text style={T.h3}>{section}</Text>
              {restaurant.dishes
                .filter((d) => d.section === section)
                .map((d) => {
                  const conflict = hardConflict(d, diet);
                  const disliked = dislikeHit(d, dislikes);
                  const inTray = tray.includes(d.id);
                  return (
                    <View key={d.id} style={[styles.item, conflict ? { opacity: 0.55 } : null]}>
                      <Pressable accessibilityRole="button" onPress={() => openDish(d.id)} style={{ flex: 1, gap: 3 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <Text style={T.strong}>{d.name}</Text>
                          {personal && topIds.includes(d.id) ? <Badge label="Top pick" /> : null}
                        </View>
                        <Text style={{ fontSize: 14, lineHeight: 20, color: C.muted }}>{d.description}</Text>
                        {dietTags(d) ? <Text style={{ fontSize: 12, color: C.muted }}>{dietTags(d)}</Text> : null}
                        {conflict ? (
                          <Text style={styles.warn}>{conflict} · not recommended for you</Text>
                        ) : disliked ? (
                          <Text style={styles.warn}>Has {disliked.toLowerCase()}, which you skip</Text>
                        ) : null}
                      </Pressable>
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <Text style={{ fontSize: 15, fontWeight: '500', color: C.ink }}>{money(d.price)}</Text>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={inTray ? `Remove ${d.name} from my order` : `Add ${d.name} to my order`}
                          onPress={() => store.toggleTray(restaurant.slug, d.id)}
                          style={[styles.addBtn, inTray && { backgroundColor: C.accent }]}>
                          <Text style={{ color: inTray ? '#FFFFFF' : C.accent, fontSize: 20, fontWeight: '600' }}>{inTray ? '✓' : '+'}</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
            </View>
          ))}
        </ScrollView>

        {tray.length ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/r/[slug]/order', params: { slug: restaurant.slug } })}
            style={styles.trayPill}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.count}>
                <Text style={{ color: C.accent, fontWeight: '700' }}>{tray.length}</Text>
              </View>
              <Text style={styles.trayText}>My order</Text>
            </View>
            <Text style={styles.trayText}>{money(trayTotal)}</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { fontSize: 34, lineHeight: 36, color: C.ink, width: 32, textAlign: 'center', marginTop: -4 },
  title: { fontSize: 19, fontWeight: '700', color: C.ink },
  pad: { paddingHorizontal: 24, paddingTop: 20 },
  carousel: { gap: 12, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 4 },
  pickCard: { width: 250, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, overflow: 'hidden' },
  matchPill: { position: 'absolute', top: 10, left: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  moods: { gap: 8, paddingHorizontal: 24, paddingTop: 14 },
  item: { flexDirection: 'row', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  warn: { fontSize: 13, fontWeight: '600', color: C.warnText },
  addBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  trayPill: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    minHeight: 56,
    borderRadius: R.md,
    backgroundColor: C.accent,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#14281E',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  count: { backgroundColor: '#FFFFFF', minWidth: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  trayText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
