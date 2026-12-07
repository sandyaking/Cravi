import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Callout, Screen, T, TopBar } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { profileTags } from '@/data/survey';
import { learnFromHistory } from '@/lib/recommend';
import { useStore } from '@/state/store';

export default function ProfileScreen() {
  const store = useStore();
  const learned = learnFromHistory(store.history);
  const likes = Object.entries(learned.flavors)
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([f]) => f);
  const dislikes = Object.entries(learned.flavors)
    .filter(([, w]) => w < 0)
    .map(([f]) => f);

  return (
    <Screen header={<TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} title="Your profile" />}>
      <View style={styles.pad}>
        <View style={styles.account}>
          {store.userId ? (
            <>
              <Text style={T.strong}>Signed in</Text>
              <Text style={[T.small, { marginBottom: 10 }]}>{store.email} · saved to your account</Text>
              <Button title="Sign out" variant="secondary" onPress={() => store.signOut().then(() => router.replace('/'))} />
            </>
          ) : (
            <>
              <Text style={T.strong}>You’re using Cravi as a guest</Text>
              <Text style={[T.small, { marginBottom: 10 }]}>Your profile is only on this device. Sign in to keep it everywhere.</Text>
              <Button title="Sign in or create account" onPress={() => router.push({ pathname: '/sign-in', params: { next: '/profile' } })} />
            </>
          )}
        </View>

        <Text style={[T.h3, { marginTop: 12 }]}>Your answers</Text>
        <View style={styles.wrap}>
          {store.profile ? (
            profileTags(store.profile).map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={{ fontSize: 14, color: C.ink }}>{t}</Text>
              </View>
            ))
          ) : (
            <Text style={T.body}>You haven’t taken the quiz yet.</Text>
          )}
        </View>
        <Button
          title={store.profile ? 'Change my answers' : 'Take the quiz'}
          variant="secondary"
          onPress={() => router.push({ pathname: '/quiz', params: { next: '/profile' } })}
        />

        <Text style={[T.h3, { marginTop: 24 }]}>What we’ve learned</Text>
        <Callout
          tone="neutral"
          body={
            likes.length || dislikes.length
              ? `From your ratings: you enjoy ${likes.join(', ') || 'a bit of everything'}${dislikes.length ? `, and you're less keen on ${dislikes.join(', ')}` : ''}.`
              : 'Rate a few meals and your learned tastes will show up here.'
          }
        />

        <Text style={[T.h3, { marginTop: 24 }]}>Privacy</Text>
        <Text style={T.small}>
          {store.userId
            ? 'This deletes your taste profile and food history from your account and this device.'
            : 'This deletes your taste profile and food history from this device.'}
        </Text>
        <Button
          title="Delete all my data"
          variant="secondary"
          onPress={() => store.deleteAllData().then(() => router.replace('/'))}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24, gap: 12 },
  account: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
});
