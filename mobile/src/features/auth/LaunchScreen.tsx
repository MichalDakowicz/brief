import { useEffect, useRef, useState } from 'react';
import { Animated, DeviceEventEmitter, Easing, Platform, Pressable, View } from 'react-native';
import { briefSystem } from '../../../modules/brief-system';
import { Logo } from '../../ui/Logo';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { LoginScreen } from './LoginScreen';
import { authLogo } from './authLogo';
import { launchDuration } from './launchTiming';

type Props = { done: () => void; ready: boolean; signedIn: boolean; short: boolean; bypass: boolean; entryReady?: boolean; returning?: boolean };
export function LaunchScreen({ done, ready, signedIn, short, bypass, entryReady = true, returning = false }: Props) {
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
    if (reduced === null || !entryReady || bypass || returning) return;
    Animated.timing(fade, { toValue: 1, duration: reduced ? 200 : 0, useNativeDriver: Platform.OS !== 'web' }).start();
    let frame: number;
    const tick = () => { const now = Date.now(); start.current ??= now; setElapsed(now - start.current); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced, fade, entryReady, bypass, returning]);
  useEffect(() => {
    if (!finished.current && !returning && ready && entryReady && (bypass || reduced !== null && (skipped || elapsed >= duration))) { finished.current = true; done(); }
  }, [ready, entryReady, bypass, returning, reduced, skipped, elapsed, duration, done]);
  useEffect(() => {
    if (Platform.OS === 'android' && !bypass && !returning && entryReady) {
      const listener = DeviceEventEmitter.addListener('brief:skip-launch', () => setSkipped(true));
      briefSystem?.setLaunchInputActive(true);
      return () => { briefSystem?.setLaunchInputActive(false); listener.remove(); };
    }
    if (Platform.OS !== 'web') return;
    const skip = (event: KeyboardEvent) => { if (!event.metaKey && !event.ctrlKey && !event.altKey) setSkipped(true); }; window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [bypass, returning, entryReady]);
  const ms = skipped ? 7000 : elapsed;
  const rise = signedIn || !ready || reduced ? 0 : Easing.bezier(.2, .7, .3, 1)(Math.max(0, Math.min(1, (ms - riseAt) / 450)));
  const loginElapsed = ms - riseAt + 6500;
  const height = authLogo.size + (!signedIn && ready && ms >= riseAt ? authLogo.taglineGap + authLogo.taglineHeight : 0);
  if (returning) return <View style={{ flex: 1, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' }}><Logo size={authLogo.size} waiting /><Text mono size={11} color={colors.secondary} style={{ position: 'absolute', bottom: 80 }}>signing you in</Text></View>;
  if (!entryReady || bypass) return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
  if (reduced && ready && !signedIn) return <Animated.View pointerEvents="none" style={{ flex: 1, opacity: fade }}><LoginScreen onRecovered={() => {}} /></Animated.View>;
  return <View style={{ flex: 1, backgroundColor: colors.ground }}>
    <Pressable accessibilityRole="button" accessibilityLabel="skip launch animation" onPress={() => setSkipped(true)} style={{ position: 'absolute', inset: 0 }} />
    <Animated.View pointerEvents="none" style={{ position: 'absolute', height, top: '50%', left: 0, right: 0, alignItems: 'center', opacity: fade, transform: [{ translateY: -height / 2 - authLogo.rise * rise }, { scale: 1 - (1 - authLogo.restScale) * rise }] }}><Logo size={authLogo.size} markOnly={shortEntry} animate={!reduced && !bypass && !skipped} elapsed={ms} short={shortEntry} waiting={!ready} />
      {!signedIn && ready && <Text size={13} color={colors.muted} style={{ position: 'absolute', top: authLogo.size + authLogo.taglineGap, lineHeight: authLogo.taglineHeight, textAlign: 'center', opacity: Math.max(0, Math.min(1, (loginElapsed - 6600) / 320)) }}>catch it, brief it, ship it.</Text>}
    </Animated.View>
    {!signedIn && ready && !reduced && loginElapsed >= 6620 && <LoginScreen onRecovered={() => {}} entry={{ elapsed: loginElapsed, reduced: false }} />}
    {!ready && (skipped || elapsed >= 6500 || reduced && elapsed >= 200) && <View style={{ position: 'absolute', bottom: 80, left: 0, right: 0, alignItems: 'center' }}><Text mono muted size={11}>holding · session check</Text></View>}
  </View>;
}
