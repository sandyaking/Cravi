import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Callout, Chip, Screen, T, TopBar } from '@/components/ui';
import { C } from '@/constants/theme';
import { EMPTY_PROFILE, SURVEY, profileTags } from '@/data/survey';
import type { Profile } from '@/data/types';
import { useStore } from '@/state/store';

export default function Quiz() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const store = useStore();
  const [answers, setAnswers] = useState<Profile>(store.profile ?? EMPTY_PROFILE);
  const [step, setStep] = useState(0);
  const done = step >= SURVEY.length;

  const finish = () => {
    store.setProfile(answers);
    const target = (next && next.startsWith('/') ? next : '/') as Href;
    router.replace(target);
  };

  if (done) {
    return (
      <Screen footer={<Button title="See my picks" onPress={finish} />}>
        <View style={styles.pad}>
          <View style={styles.check}>
            <Text style={{ color: C.accent, fontSize: 28, fontWeight: '700' }}>✓</Text>
          </View>
          <Text style={[T.h1, { marginTop: 24 }]}>Here’s your taste</Text>
          <Text style={[T.body, { marginTop: 8, marginBottom: 24 }]}>
            We’ll use this at every restaurant. Rating your meals makes it sharper.
          </Text>
          <View style={styles.wrap}>
            {profileTags(answers).map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={{ fontSize: 15, fontWeight: '500', color: C.ink }}>{t}</Text>
              </View>
            ))}
          </View>
          <Text style={[T.small, { marginTop: 24 }]}>You can change these anytime in your profile.</Text>
        </View>
      </Screen>
    );
  }

  const q = SURVEY[step];
  const value = answers[q.key];
  const isOn = (opt: string, i: number) => (q.multi ? (value as string[]).includes(opt) : value === i);
  const toggle = (opt: string, i: number) => {
    setAnswers((a) => {
      if (q.multi) {
        const arr = a[q.key] as string[];
        return { ...a, [q.key]: arr.includes(opt) ? arr.filter((x) => x !== opt) : [...arr, opt] };
      }
      return { ...a, [q.key]: a[q.key] === i ? null : i };
    });
  };
  const answered = q.multi ? (value as string[]).length > 0 : value !== null;
  const progress = `${Math.round(((step + 1) / SURVEY.length) * 100)}%` as const;

  return (
    <Screen
      header={
        <TopBar
          onBack={() => (step > 0 ? setStep(step - 1) : router.back())}
          right={<Button title="Skip" variant="ghost" onPress={() => setStep(step + 1)} />}
        />
      }
      footer={
        <Button
          title={step === SURVEY.length - 1 ? 'Show my taste profile' : answered ? 'Next' : 'None of these'}
          onPress={() => setStep(step + 1)}
        />
      }>
      <View style={styles.pad}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: progress }]} />
        </View>
        <Text style={[T.eyebrow, { marginTop: 20 }]}>
          Question {step + 1} of {SURVEY.length}
        </Text>
        <Text style={[T.h1, { marginTop: 8, fontSize: 28 }]}>{q.title}</Text>
        <Text style={[T.body, { marginTop: 6, marginBottom: 24, fontSize: 15 }]}>{q.sub}</Text>
        <View style={styles.wrap}>
          {q.options.map((opt, i) => (
            <Chip key={opt} label={opt} selected={isOn(opt, i)} onPress={() => toggle(opt, i)} full={!q.multi} />
          ))}
        </View>
        {q.key === 'diet' ? (
          <View style={{ marginTop: 24 }}>
            <Callout tone="warn" body="We never recommend dishes that conflict with these. Always confirm allergies with your server." />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24, paddingTop: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  track: { height: 6, backgroundColor: C.line, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.accent, borderRadius: 3 },
  check: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.accentTint, alignItems: 'center', justifyContent: 'center', marginTop: 32 },
  tag: { backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
});
