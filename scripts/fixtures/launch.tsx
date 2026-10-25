import { registerRootComponent } from 'expo';
import { useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { GeistMono_400Regular, GeistMono_500Medium } from '@expo-google-fonts/geist-mono';
import { LaunchScreen } from '../../mobile/src/features/auth/LaunchScreen';
import { LoginScreen } from '../../mobile/src/features/auth/LoginScreen';
import { UIProvider } from '../../mobile/src/ui/UIProvider';
import { Text } from '../../mobile/src/ui/Text';
import { Logo } from '../../mobile/src/ui/Logo';

if (Platform.OS === 'web') {
  const motion = new URL(window.location.href).searchParams.get('motion');
  if (motion) AccessibilityInfo.isReduceMotionEnabled = async () => motion === 'reduce';
}

function Fixture() {
  const [fonts] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono: GeistMono_400Regular, GeistMono_500Medium });
  const [scenario, setScenario] = useState('signed out'); const [key, setKey] = useState(0); const [finished, setFinished] = useState(false);
  const [ready, setReady] = useState(true); const [signedIn, setSignedIn] = useState(false);
  const [stamp, setStamp] = useState<number | null>(null); const [start, setStart] = useState(Date.now);
  const [frame, setFrame] = useState<number | null>(null);
  const play = (value: string) => { setScenario(value); setFinished(false); setKey(key => key + 1); setReady(!['slow session', 'auth return'].includes(value)); setSignedIn(['signed in', 'after update', 'offline'].includes(value)); setStart(Date.now()); setStamp(null); setFrame(null); };
  return <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: '#090A0C', alignItems: 'center' }}><View style={{ width: '100%', maxWidth: Platform.OS === 'web' ? 360 : 430, flex: 1 }}><UIProvider>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 8, backgroundColor: '#0E0F11' }}>{['signed out', 'signed in', 'after update', 'slow session', 'offline', 'notification', 'shared in', 'auth return'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={value} onPress={() => play(value)} style={{ padding: 8, backgroundColor: '#23262B' }}><Text size={12}>{value}</Text></Pressable>)}
      {['resolve signed out', 'resolve signed in'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={value} onPress={() => { setReady(true); setSignedIn(value.endsWith('signed in')); }} style={{ padding: 8, backgroundColor: '#23262B' }}><Text size={12}>{value}</Text></Pressable>)}
    </View>
    <View style={{ height: 560, backgroundColor: '#0E0F11' }}>{fonts && (frame !== null ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Logo size={60} animate elapsed={frame} short={scenario === 'signed in'} markOnly={scenario === 'signed in'} /></View> : finished ? signedIn ? <Text>{scenario === 'notification' ? 'destination chat' : 'dump'}{scenario === 'offline' ? ' · not syncing' : ''}</Text> : scenario === 'shared in' ? <Text>capture sheet over dump</Text> : scenario === 'notification' ? <Text>destination chat</Text> : <LoginScreen onRecovered={() => {}} /> : <LaunchScreen key={key} done={() => { setFinished(true); setStamp(Date.now() - start); }} ready={ready} signedIn={signedIn} short={['signed in', 'offline'].includes(scenario)} bypass={['notification', 'shared in', 'auth return'].includes(scenario)} returning={scenario === 'auth return' && !ready} />)}</View>
    <Text>{`result ${finished ? 'finished' : 'playing'} · ${stamp ?? 'pending'} ms`}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{[0, 240, 800, 1496, 2108, 2720, 3400, 3450, 3890, 6500].map(ms => <Pressable key={ms} accessibilityRole="button" accessibilityLabel={`frame ${ms}`} onPress={() => setFrame(ms)} style={{ padding: 6 }}><Text size={11}>{ms}</Text></Pressable>)}</View>
  </UIProvider></View></SafeAreaView></SafeAreaProvider>;
}
registerRootComponent(Fixture);
