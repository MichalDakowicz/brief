import { View } from 'react-native';
import { Logo } from '../../ui/Logo';
import { Text } from '../../ui/Text';
import { colors } from '../../design/tokens';
import { authLogo } from './authLogo';

export function AuthLockup({ waiting = false, tagline = true }: { waiting?: boolean; tagline?: boolean }) {
  const height = authLogo.size + (tagline ? authLogo.taglineGap + authLogo.taglineHeight : 0);
  return <View pointerEvents="none" style={{ position: 'absolute', height, top: '50%', left: 0, right: 0, alignItems: 'center', transform: [{ translateY: -height / 2 - authLogo.rise }, { scale: authLogo.restScale }] }}>
    <Logo size={authLogo.size} waiting={waiting} />
    {tagline && <Text size={13} color={colors.muted} style={{ position: 'absolute', top: authLogo.size + authLogo.taglineGap, lineHeight: authLogo.taglineHeight, textAlign: 'center' }}>catch it, brief it, ship it.</Text>}
  </View>;
}
