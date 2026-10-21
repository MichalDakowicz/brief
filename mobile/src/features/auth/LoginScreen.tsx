import { useState } from 'react';
import { Pressable, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../design/tokens';
import { oauth } from './useAuth';
import { DeviceScanner } from './DeviceScanner';
import { EmailScreen } from './EmailScreen';
import { Text } from '../../ui/Text';
import { Logo } from '../../ui/Logo';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UIProvider';

export function LoginScreen({ reset, onRecovered, animate = false }: { reset?: boolean; onRecovered: () => void; animate?: boolean }) {
  const [scan, setScan] = useState(false); const [email, setEmail] = useState(false); const [busy, setBusy] = useState<'google' | 'github' | null>(null);
  const [skip, setSkip] = useState(false); const insets = useSafeAreaInsets(); const ui = useUI();
  const signIn = async (provider: 'google' | 'github') => {
    setBusy(provider);
    try { await oauth(provider); await AsyncStorage.setItem('brief:last-provider', provider); }
    catch (err) { ui.toast({ text: `${provider} sign-in failed · ${err instanceof Error ? err.message : String(err)}`, tone: 'error', retry: () => { void signIn(provider); } }); }
    finally { setBusy(null); }
  };
  if (scan) return <DeviceScanner onBack={() => setScan(false)} />;
  if (email || reset) return <EmailScreen onBack={() => { setEmail(false); if (reset) onRecovered(); }} recovery={reset} onRecovered={onRecovered} />;
  return <View style={{ flex: 1, backgroundColor: colors.ground, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16), paddingHorizontal: 24 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="skip launch animation" onPress={() => setSkip(true)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}><Logo key={String(skip)} animate={!skip && animate} waiting={!!busy} /><Text color={colors.muted}>catch it, brief it, ship it.</Text></Pressable>
    <View style={{ gap: 10 }}><Button label="google" brand="google" tone="white" busy={busy === 'google'} disabled={!!busy && busy !== 'google'} onPress={() => { void signIn('google'); }} /><Button label="github" brand="github" busy={busy === 'github'} disabled={!!busy && busy !== 'github'} onPress={() => { void signIn('github'); }} /><Button label="email" icon="email" tone="outline" disabled={!!busy} onPress={() => setEmail(true)} /><Button label="scan a code" tone="ghost" onPress={() => setScan(true)} /></View>
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', paddingTop: 12 }}><Text mono muted size={10}>continuing means you accept the</Text><Text mono muted size={10} onPress={() => ui.toast({ text: 'terms and privacy are not published for this development build', tone: 'waiting' })}>terms · privacy</Text></View>
  </View>;
}
