import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../design/tokens';
import { oauth } from './useAuth';
import { DeviceScanner } from './DeviceScanner';
import { EmailScreen } from './EmailScreen';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { useUI, useToastAnchor } from '../../ui/UIProvider';
import { AuthLockup } from './AuthLockup';
import { useTextScale } from '../../ui/DisplayPreferences';

export function LoginScreen({ reset, onRecovered, entry }: { reset?: boolean; onRecovered: () => void; entry?: { elapsed: number; reduced: boolean } }) {
  const [scan, setScan] = useState(false); const [email, setEmail] = useState(false); const [busy, setBusy] = useState<'google' | 'github' | null>(null);
  const [last, setLast] = useState<string | null>(null); const [height, setHeight] = useState(280);
  const insets = useSafeAreaInsets(); const ui = useUI();
  const textScale = useTextScale();
  useToastAnchor(scan || email || reset ? null : height + insets.bottom + 16);
  useEffect(() => { void AsyncStorage.getItem('brief:last-provider').then(setLast); }, []);
  const signIn = async (provider: 'google' | 'github') => {
    setBusy(provider);
    try { await oauth(provider); }
    catch { ui.toast({ text: `${provider} sign-in failed`, tone: 'error', retry: () => { void signIn(provider); } }); }
    finally { setBusy(null); }
  };
  if (scan) return <DeviceScanner onBack={() => setScan(false)} />;
  if (email || reset) return <EmailScreen onBack={() => { setEmail(false); if (reset) onRecovered(); }} recovery={reset} onRecovered={onRecovered} />;
  const option = (index: number, content: React.ReactNode) => <Option key={index} progress={entry ? entry.reduced ? 1 : Math.max(0, Math.min(1, (entry.elapsed - 6620 - index * 60) / 320)) : 1}>{content}</Option>;
  const labelStyle = { fontSize: 14 * textScale, fontFamily: fonts.semibold };
  return <View style={{ flex: 1, backgroundColor: entry ? 'transparent' : colors.ground }}>
    {!entry && <AuthLockup waiting={!!busy} />}
    <View onLayout={event => setHeight(event.nativeEvent.layout.height)} style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 16, gap: 9 }}>
      {option(0, <View><Button label={busy === 'google' ? 'google opening' : 'google'} brand="google" labelStyle={labelStyle} tone="white" disabled={!!busy} onPress={() => { void signIn('google'); }} style={{ opacity: busy && busy !== 'google' ? .42 : 1 }} />{last === 'google' && <LastUsed />}</View>)}
      {option(1, <View><Button label={busy === 'github' ? 'github opening' : 'github'} brand="github" labelStyle={labelStyle} disabled={!!busy} onPress={() => { void signIn('github'); }} style={{ borderWidth: 1, borderColor: colors.edge, opacity: busy && busy !== 'github' ? .42 : 1 }} />{last === 'github' && <LastUsed />}</View>)}
      {option(2, <View><Button label="email" labelStyle={labelStyle} icon="email" tone="outline" disabled={!!busy} onPress={() => setEmail(true)} />{last === 'email' && <LastUsed />}</View>)}
      {option(3, <Button label="scan a code" icon="qr" tone="ghost" disabled={!!busy} onPress={() => setScan(true)} labelStyle={{ fontSize: 14 * textScale, color: colors.secondary }} />)}
      {option(4, <Text mono size={9.5} color={colors.quiet} style={{ textAlign: 'center' }} onPress={() => ui.toast({ text: 'terms and privacy are not published for this development build', tone: 'waiting' })}>continuing means you accept the terms and privacy</Text>)}
    </View>
  </View>;
}
function LastUsed() { return <View accessible accessibilityLabel="last used on this phone" style={{ position: 'absolute', left: 16, top: 23, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.live }} />; }
function Option({ progress, children }: { progress: number; children: React.ReactNode }) {
  const eased = 1 - (1 - progress) ** 3;
  return <Animated.View pointerEvents={progress < 1 ? 'none' : 'auto'} style={{ opacity: eased, transform: [{ translateY: 6 * (1 - eased) }] }}>{children}</Animated.View>;
}
