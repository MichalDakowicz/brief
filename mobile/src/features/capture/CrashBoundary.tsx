import { Component, type ReactNode, type ErrorInfo } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { crashContext } from './crashStore';
import { parseCrash } from './crashReport';

export class CrashBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    void (async () => {
      const stack = `${error.name}: ${error.message}\n${error.stack ?? ''}\n${info.componentStack ?? ''}`.slice(0, 30000);
      const signature = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, stack);
      const context = await crashContext().catch(() => undefined);
      const old = parseCrash(await AsyncStorage.getItem('brief:crash'));
      const same = old?.signature === signature && old.buildId === context?.buildId;
      await AsyncStorage.setItem('brief:crash', JSON.stringify({ signature, stack, count: same ? old.count + 1 : 1, filedCount: same ? old.filedCount ?? 0 : 0, at: Date.now(), buildId: context?.buildId, version: context?.version, development: __DEV__ }));
    })().catch(() => {});
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <View style={{ flex: 1, backgroundColor: colors.ground, padding: 24, justifyContent: 'center', gap: 20 }}><Text size={24} weight="semibold">brief crashed</Text><Text muted>the report stays on this phone until you file it.</Text><Button label="open brief again" tone="live" onPress={() => this.setState({ failed: false })} /></View>;
  }
}
