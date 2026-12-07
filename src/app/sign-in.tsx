import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Callout, Screen, T, TopBar } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/state/store';

/**
 * Passwordless sign-in: we email a 6-digit code (and, on the web, a link).
 * New and returning members use the same screen.
 */
export default function SignIn() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const store = useStore();
  const [email, setEmail] = useState('');
  const [adult, setAdult] = useState(store.confirmedAdult);
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goNext = () => router.replace((next && next.startsWith('/') ? next : '/profile') as Href);

  const send = async () => {
    const addr = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(addr)) return setError('Enter a valid email address.');
    if (!adult) return setError('Please confirm you’re 18 or older.');
    setError(null);
    setBusy(true);
    store.setConfirmedAdult(true);
    const redirect = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/profile` : undefined;
    const { error: err } = await supabase.auth.signInWithOtp({ email: addr, options: { emailRedirectTo: redirect } });
    setBusy(false);
    if (err) return setError(err.message);
    setSentTo(addr);
  };

  const verify = async () => {
    if (!sentTo) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.verifyOtp({ email: sentTo, token: code.trim(), type: 'email' });
    setBusy(false);
    if (err) return setError('That code didn’t work. Check the latest email, or send a new code.');
    goNext();
  };

  if (store.userId) {
    return (
      <Screen header={<TopBar onBack={() => router.back()} />} footer={<Button title="Continue" onPress={goNext} />}>
        <View style={styles.pad}>
          <Text style={T.h1}>You’re signed in</Text>
          <Text style={[T.body, { marginTop: 8 }]}>Signed in as {store.email}. Your taste profile and meals are saved to your account.</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      header={<TopBar onBack={() => router.back()} />}
      footer={
        busy ? (
          <ActivityIndicator color={C.accent} style={{ height: 52 }} />
        ) : sentTo ? (
          <>
            <Button title="Sign in" onPress={verify} />
            <Button title="Use a different email" variant="ghost" onPress={() => setSentTo(null)} />
          </>
        ) : (
          <Button title="Email me a sign-in code" onPress={send} />
        )
      }>
      <View style={styles.pad}>
        <Text style={T.h1}>{sentTo ? 'Check your email' : 'Save your taste profile'}</Text>
        <Text style={[T.body, { marginTop: 8, marginBottom: 24 }]}>
          {sentTo
            ? `We sent a 6-digit code to ${sentTo}. Enter it below${Platform.OS === 'web' ? ', or tap the link in the email' : ''}.`
            : 'Sign in to keep your picks, ratings and food history on any device. No password needed.'}
        </Text>

        {sentTo ? (
          <TextInput
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            placeholderTextColor={C.starEmpty}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={8}
            accessibilityLabel="Sign-in code"
            style={[styles.input, styles.code]}
            onSubmitEditing={verify}
          />
        ) : (
          <>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={C.starEmpty}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              accessibilityLabel="Email"
              style={styles.input}
              onSubmitEditing={send}
            />
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: adult }}
              onPress={() => setAdult(!adult)}
              style={styles.checkRow}>
              <View style={[styles.box, adult && { backgroundColor: C.accent, borderColor: C.accent }]}>
                {adult ? <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>✓</Text> : null}
              </View>
              <Text style={{ flex: 1, fontSize: 15, color: C.ink }}>I’m 18 or older</Text>
            </Pressable>
          </>
        )}

        {error ? (
          <View style={{ marginTop: 16 }}>
            <Callout tone="warn" body={error} />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24, paddingTop: 8 },
  label: { fontSize: 14, fontWeight: '600', color: C.ink, marginBottom: 6 },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: C.lineStrong,
    borderRadius: R.md,
    backgroundColor: C.card,
    paddingHorizontal: 16,
    fontSize: 17,
    color: C.ink,
  },
  code: { fontSize: 26, letterSpacing: 8, textAlign: 'center', fontWeight: '600' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, marginTop: 12 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 1.5, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
});
