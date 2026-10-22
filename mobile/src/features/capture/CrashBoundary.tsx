import { Component, type ReactNode, type ErrorInfo } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';

export class CrashBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    void (async () => {
      const stack = `${error.name}: ${error.message}\n${error.stack ?? ''}\n${info.componentStack ?? ''}`.slice(0, 30000);
      const signature = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, stack);
      const previous = await AsyncStorage.getItem('brief:crash'); const old = previous ? JSON.parse(previous) : null;
      await AsyncStorage.setItem('brief:crash', JSON.stringify({ signature, stack, count: old?.signature === signature ? old.count + 1 : 1, filedCount: old?.signature === signature ? old.filedCount ?? 0 : 0, at: Date.now() }));
    })();
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <View style={{ flex: 1, backgroundColor: colors.ground, padding: 24, justifyContent: 'center', gap: 20 }}><Text size={24} weight="semibold">brief crashed</Text><Text muted>the report stays on this phone until you file it.</Text><Button label="open brief again" tone="live" onPress={() => this.setState({ failed: false })} /></View>;
  }
}
