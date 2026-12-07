import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Callout, Chip, DishSwatch, Screen, T, TopBar } from '@/components/ui';
import { allergenText, dietTags, dislikeHit, hardConflict, money, rankDishes } from '@/lib/recommend';
import { useStore } from '@/state/store';
import { useRestaurant } from '@/lib/use-restaurant';

const NOT_FOR_ME = ['Not in the mood', "Don't like an ingredient", 'Too pricey'];

export default function DishDetail() {
  const { slug, id } = useLocalSearchParams<{ slug: string; id: string }>();
  const store = useStore();
  const [askWhy, setAskWhy] = useState(false);
  const { restaurant, loading } = useRestaurant(slug);
  const dish = restaurant?.dishes.find((d) => d.id === id);
  if (!restaurant || !dish) return loading ? null : <Redirect href="/" />;

  const profile = store.profile;
  const ranked = rankDishes(restaurant, profile, store.history, { hidden: store.hidden[restaurant.slug] });
  const rank = ranked.findIndex((r) => r.dish.id === dish.id);
  const conflict = hardConflict(dish, profile?.diet ?? []);
  const disliked = dislikeHit(dish, profile?.dislikes ?? []);
  const inTray = (store.trays[restaurant.slug] ?? []).includes(dish.id);

  let why: { title: string; body: string; tone: 'good' | 'warn' | 'neutral' };
  if (conflict) why = { title: 'Not recommended for you', body: `${conflict}. Always confirm with your server.`, tone: 'warn' };
  else if (disliked) why = { title: 'Heads up', body: `This has ${disliked.toLowerCase()}, which you said you skip.`, tone: 'warn' };
  else if (rank >= 0 && rank < 4) why = { title: profile ? 'Why we picked this' : 'Popular here', body: `${ranked[rank].reason}.`, tone: 'good' };
  else why = { title: 'Fits your needs', body: 'Not a top pick for you today, but nothing here conflicts with your profile.', tone: 'neutral' };

  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/r/[slug]/menu', params: { slug: restaurant.slug } }));

  return (
    <Screen
      header={<TopBar onBack={close} title={restaurant.name} />}
      footer={
        askWhy ? null : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Not for me" variant="secondary" style={{ flex: 1 }} onPress={() => setAskWhy(true)} />
            <Button
              title={inTray ? 'Remove from order' : 'Add to my order'}
              style={{ flex: 1.4 }}
              onPress={() => {
                store.toggleTray(restaurant.slug, dish.id);
                close();
              }}
            />
          </View>
        )
      }>
      <View style={styles.pad}>
        <DishSwatch tint={dish.tint} height={170} radius={16} />
        <View style={styles.titleRow}>
          <Text style={[T.h2, { flex: 1 }]}>{dish.name}</Text>
          <Text style={{ fontSize: 18, fontWeight: '600' }}>{money(dish.price)}</Text>
        </View>
        <Text style={T.body}>
          {dish.description}.{dietTags(dish) ? ` ${dietTags(dish)}.` : ''}
        </Text>
        <Text style={[T.small, { marginTop: 10 }]}>
          <Text style={{ fontWeight: '700', color: '#1C1B19' }}>Allergens: </Text>
          {allergenText(dish)}
        </Text>
        <View style={{ marginTop: 16 }}>
          <Callout title={why.title} body={why.body} tone={why.tone} />
        </View>
        {askWhy ? (
          <View style={{ marginTop: 20, gap: 10 }}>
            <Text style={T.strong}>What’s not right?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {NOT_FOR_ME.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  onPress={() => {
                    store.hide(restaurant.slug, dish.id);
                    close();
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24, paddingTop: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 18, marginBottom: 6 },
});
