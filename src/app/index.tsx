import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Screen, T } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { RESTAURANTS } from '@/data/restaurants';
import { fetchRestaurantList } from '@/lib/api';
import { profileTags } from '@/data/survey';
import { useStore } from '@/state/store';

export default function Home() {
  const { profile, visits, userId } = useStore();
  const [restaurants, setRestaurants] = useState(RESTAURANTS.map(({ slug, name, tagline }) => ({ slug, name, tagline })));
  useEffect(() => {
    fetchRestaurantList().then(setRestaurants);
  }, []);

  return (
    <Screen>
      <View style={styles.wrap}>
        <Text style={styles.brand}>Cravi</Text>
        <Text style={[T.h1, { marginTop: 24 }]}>What should you order?</Text>
        <Text style={[T.body, { marginTop: 8 }]}>
          Scan the QR code on your table, or pick a restaurant below. We’ll rank the menu for your taste.
        </Text>

        <View style={styles.scanCard}>
          <Text style={T.strong}>Scan a table QR code</Text>
          <Text style={[T.small, { marginTop: 4 }]}>
            The in-app scanner comes in the next build step. For now, a QR code opens the restaurant link directly.
          </Text>
        </View>

        <Text style={[T.h3, { marginTop: 28, marginBottom: 10 }]}>Restaurants</Text>
        {restaurants.map((r) => (
          <Pressable
            key={r.slug}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/r/[slug]', params: { slug: r.slug } })}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
            <View style={{ flex: 1 }}>
              <Text style={T.strong}>{r.name}</Text>
              <Text style={T.small}>{r.tagline}</Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        ))}

        <Text style={[T.h3, { marginTop: 28, marginBottom: 10 }]}>You</Text>
        <View style={styles.youCard}>
          <Text style={T.strong}>{profile ? 'Your taste profile' : 'No taste profile yet'}</Text>
          {!userId ? (
            <Button
              title="Sign in to save it to an account"
              variant="ghost"
              style={{ alignItems: 'flex-start', paddingHorizontal: 0 }}
              onPress={() => router.push({ pathname: '/sign-in', params: { next: '/' } })}
            />
          ) : null}
          <Text style={[T.small, { marginTop: 4 }]}>
            {profile ? profileTags(profile).slice(0, 4).join(' · ') : 'Take the 1-minute quiz to get personal picks.'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Button
              title={profile ? 'Edit profile' : 'Take the quiz'}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => router.push(profile ? '/profile' : '/quiz')}
            />
            <Button title={`My food (${visits.length})`} variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/history')} />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingTop: 16 },
  brand: { fontSize: 20, fontWeight: '800', color: C.accent, letterSpacing: -0.3 },
  scanCard: { marginTop: 20, backgroundColor: C.accentTint, borderRadius: R.md, padding: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: R.md,
    padding: 16,
    marginBottom: 10,
  },
  chev: { fontSize: 26, color: C.muted, marginLeft: 8 },
  youCard: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: 16 },
});
