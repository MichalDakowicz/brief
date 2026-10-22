import { View } from 'react-native';
import { Logo } from '../../ui/Logo';
import { Text } from '../../ui/Text';
import { colors } from '../../design/tokens';
import { authLogo } from './authLogo';

export function AuthLockup({ waiting = false, tagline = true }: { waiting?: boolean; tagline?: boolean }) {
  return <View pointerEvents="none" style={{ position: 'absolute', top: '50%', left: 0, right: 0, alignItems: 'center', transform: [{ translateY: -authLogo.size / 2 - authLogo.rise }, { scale: authLogo.restScale }] }}>
    <Logo size={authLogo.size} waiting={waiting} />
    {tagline && <Text size={13} color={colors.muted} style={{ position: 'absolute', top: authLogo.size + authLogo.taglineGap, textAlign: 'center' }}>catch it, brief it, ship it.</Text>}
  </View>;
}
