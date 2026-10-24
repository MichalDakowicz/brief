import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, View } from 'react-native';
import { Logo } from '../../ui/Logo';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { LoginScreen } from './LoginScreen';
import { authLogo } from './authLogo';
import { launchDuration } from './launchTiming';

type Props = { done: () => void; ready: boolean; signedIn: boolean; short: boolean; bypass: boolean; entryReady?: boolean };
export function LaunchScreen({ done, ready, signedIn, short, bypass, entryReady = true }: Props) {
  const reduced = useReducedMotion();
  const [elapsed, setElapsed] = useState(0); const [skipped, setSkipped] = useState(false);
  const shortEntry = signedIn && short;
  const [resolvedAt, setResolvedAt] = useState<number | null>(ready ? 0 : null);
  if (ready && resolvedAt === null) setResolvedAt(elapsed);
  const start = useRef<number | null>(null); const finished = useRef(false);
  const [fade] = useState(() => new Animated.Value(0));
  const riseAt = Math.max(6500, resolvedAt ?? 6500);
  const duration = launchDuration({ bypass, reduced: reduced === true, short, signedIn, resolvedAt });
  useEffect(() => {
    if (reduced === null || !entryReady || bypass) return;
    Animated.timing(fade, { toValue: 1, duration: reduced ? 200 : 0, useNativeDriver: Platform.OS !== 'web' }).start();
    let frame: number;
    const tick = () => { const now = Date.now(); start.current ??= now; setElapsed(now - start.current); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced, fade, entryReady, bypass]);
  useEffect(() => {
    if (!finished.current && ready && entryReady && (bypass || reduced !== null && (skipped || elapsed >= duration))) { finished.current = true; done(); }
  }, [ready, entryReady, bypass, reduced, skipped, elapsed, duration, done]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const skip = () => setSkipped(true); window.addEventListener('keydown', skip, { once: true });
    return () => window.removeEventListener('keydown', skip);
  }, []);
  const ms = skipped ? 7000 : elapsed;
  const rise = signedIn || !ready || reduced ? 0 : Easing.bezier(.2, .7, .3, 1)(Math.max(0, Math.min(1, (ms - riseAt) / 450)));
  const loginElapsed = ms - riseAt + 6500;
  if (!entryReady || bypass) return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
  return <View style={{ flex: 1, backgroundColor: colors.ground }}>
    <Pressable accessibilityRole="button" accessibilityLabel="skip launch animation" onPress={() => setSkipped(true)} style={{ position: 'absolute', inset: 0 }} />
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: '50%', left: 0, right: 0, alignItems: 'center', opacity: fade, transform: [{ translateY: -authLogo.size / 2 - authLogo.rise * rise }, { scale: 1 - (1 - authLogo.restScale) * rise }] }}><Logo size={authLogo.size} animate={!reduced && !bypass && !skipped} elapsed={ms} short={shortEntry} waiting={!ready} />
      {!signedIn && ready && <Text size={13} color={colors.muted} style={{ position: 'absolute', top: authLogo.size + authLogo.taglineGap, textAlign: 'center', opacity: Math.max(0, Math.min(1, (loginElapsed - 6600) / 320)) }}>catch it, brief it, ship it.</Text>}
    </Animated.View>
    {!signedIn && ready && !reduced && loginElapsed >= 6620 && <LoginScreen onRecovered={() => {}} entry={{ elapsed: loginElapsed, reduced: false }} />}
    {!ready && elapsed >= duration && <View style={{ position: 'absolute', bottom: 32 }}><Text mono muted size={10}>holding · session check</Text></View>}
  </View>;
}
