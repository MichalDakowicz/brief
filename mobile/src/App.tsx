import { View, Platform } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { GeistMono_500Medium } from '@expo-google-fonts/geist-mono/500Medium';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { useAuth } from './features/auth/useAuth';
import { LoginScreen } from './features/auth/LoginScreen';
import { DataProvider } from './features/data/DataProvider';
import { Navigation } from './features/navigation/Navigation';
import { MobileShell } from './features/navigation/MobileShell';
import { UIProvider } from './ui/UIProvider';
import { colors } from './design/tokens';
import { UsbAwakeNotice } from './features/settings/UsbAwakeNotice';
import { Text } from './ui/Text';
import { IncomingShares } from './features/capture/IncomingShares';
import { CrashBoundary } from './features/capture/CrashBoundary';
import { LaunchGate } from './features/auth/LaunchGate';
import { EntryProvider } from './features/navigation/EntryProvider';
import { AuthNotices } from './features/auth/AuthNotices';
import { PictureProvider } from './features/briefs/PictureProvider';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync();

export function App() {
  const auth = useAuth();
  const [fonts, fontError] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono: GeistMono_400Regular, GeistMono_500Medium });
  const [launched, setLaunched] = useState(false); const [short, setShort] = useState<boolean | null>(null);
  const version = Constants.expoConfig?.version ?? '0.1.0';
  const finishLaunch = useCallback(() => { setLaunched(true); void AsyncStorage.setItem('brief:entry-version', version).catch(() => {}); }, [version]);
  useEffect(() => { let active = true; void AsyncStorage.getItem('brief:entry-version').then(value => { if (active) setShort(value === version); }).catch(() => { if (active) setShort(false); }); return () => { active = false; }; }, [version]);
  useEffect(() => { if (fonts || fontError) void SplashScreen.hideAsync(); }, [fonts, fontError]);
  return <CrashBoundary><EntryProvider><SafeAreaProvider><StatusBar style="light" /><View style={{ flex: 1, backgroundColor: '#090A0C', alignItems: 'center' }}><View style={{ flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : undefined, backgroundColor: colors.ground }}><UIProvider key={auth.session?.user.id ?? 'signed-out'}><PictureProvider><IncomingShares>
    <AuthNotices error={auth.error} clear={auth.clearError} />
    {fontError ? <Text color={colors.rose}>{fontError.message}</Text> : !fonts ? <View style={{ flex: 1, backgroundColor: colors.ground }} /> : !launched || !auth.ready || auth.returning ? <LaunchGate done={finishLaunch} ready={auth.ready && short !== null} returning={auth.returning} signedIn={!!auth.session} short={short === true} /> : !auth.session || auth.reset ? <LoginScreen reset={auth.reset} onRecovered={() => auth.setReset(false)} /> : <DataProvider key={auth.session.user.id} userId={auth.session.user.id}><Navigation><MobileShell /></Navigation></DataProvider>}
  </IncomingShares><UsbAwakeNotice /></PictureProvider></UIProvider></View></View></SafeAreaProvider></EntryProvider></CrashBoundary>;
}
