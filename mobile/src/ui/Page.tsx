import { ScrollView, View, RefreshControl, Pressable } from 'react-native';
import type { ComponentRef, ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../design/tokens';
import { useNavigation } from '../features/navigation/Navigation';
import { useData } from '../features/data/DataProvider';
import { IconButton } from './IconButton';
import { Text } from './Text';

export function Page({ title, subtitle, children, back = false, action, noNav = false, onTitlePress }: { title?: string; subtitle?: string; children: ReactNode; back?: boolean; action?: ReactNode; noNav?: boolean; onTitlePress?: () => void }) {
  const insets = useSafeAreaInsets(); const nav = useNavigation(); const store = useData();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [nav.route]);
  return <ScrollView ref={scroll} style={{ flex: 1, backgroundColor: colors.ground }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + (noNav ? 32 : 100), gap: 16 }} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={store.syncing} onRefresh={store.retry} tintColor={colors.live} />}>
    {title && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>{back && <IconButton name="back" label="back" onPress={nav.back} />}<Pressable disabled={!onTitlePress} accessibilityRole={onTitlePress ? 'button' : undefined} accessibilityLabel={onTitlePress ? `${title}, choose shelf` : undefined} onPress={onTitlePress} style={{ flex: 1 }}><Text accessibilityRole="header" size={back ? 24 : 26} weight="semibold">{title}</Text>{subtitle && <Text mono muted size={12}>{subtitle}</Text>}</Pressable>{action}</View>}{children}
  </ScrollView>;
}
