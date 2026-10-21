import { View, ActivityIndicator, Platform } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { useAuth } from './features/auth/useAuth';
import { LoginScreen } from './features/auth/LoginScreen';
import { DataProvider } from './features/data/DataProvider';
import { Navigation } from './features/navigation/Navigation';
import { MobileShell } from './features/navigation/MobileShell';
import { UIProvider } from './ui/UIProvider';
import { colors } from './design/tokens';
import { Text } from './ui/Text';
import { IncomingShares } from './features/capture/IncomingShares';
import { CrashBoundary } from './features/capture/CrashBoundary';
import { LaunchScreen } from './features/auth/LaunchScreen';
import { AuthNotices } from './features/auth/AuthNotices';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync();

export function App() {
  const auth = useAuth();
  const [fonts, fontError] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono: GeistMono_400Regular });
  const [launched, setLaunched] = useState(false); const finishLaunch = useCallback(() => setLaunched(true), []);
  useEffect(() => { if (auth.ready && (fonts || fontError)) void SplashScreen.hideAsync(); }, [auth.ready, fonts, fontError]);
  return <CrashBoundary><SafeAreaProvider><StatusBar style="light" /><View style={{ flex: 1, backgroundColor: '#090A0C', alignItems: 'center' }}><View style={{ flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : undefined, backgroundColor: colors.ground }}><UIProvider key={auth.session?.user.id ?? 'signed-out'}><IncomingShares>
    <AuthNotices error={auth.error} clear={auth.clearError} />
    {fontError ? <Text color={colors.rose}>{fontError.message}</Text> : !auth.ready || !fonts ? <ActivityIndicator color={colors.live} style={{ flex: 1 }} /> : !launched ? <LaunchScreen done={finishLaunch} /> : !auth.session || auth.reset ? <LoginScreen reset={auth.reset} onRecovered={() => auth.setReset(false)} /> : <DataProvider key={auth.session.user.id} userId={auth.session.user.id}><Navigation><MobileShell /></Navigation></DataProvider>}
  </IncomingShares></UIProvider></View></View></SafeAreaProvider></CrashBoundary>;
}
