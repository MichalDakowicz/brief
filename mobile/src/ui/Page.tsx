import { ScrollView, View, RefreshControl, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import type { ComponentRef, ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../design/tokens';
import { useNavigation } from '../features/navigation/Navigation';
import { useData } from '../features/data/DataProvider';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Text } from './Text';
import { useToastAnchor, useUI } from './UIProvider';
import { useReducedMotion } from './useReducedMotion';

type Props = { count?: number | string; title?: string; subtitle?: string; children: ReactNode; back?: boolean; action?: ReactNode; noNav?: boolean; onTitlePress?: () => void; titleChevron?: boolean; footer?: ReactNode; fixedHeader?: boolean; chat?: boolean; art?: ReactNode; collapsible?: boolean; customHeader?: ReactNode; compactHeader?: ReactNode; gap?: number; scrollTarget?: { y: number; key: number } };
export function Page({ title, subtitle, children, back = false, action, noNav = false, onTitlePress, titleChevron, footer, fixedHeader = false, chat = false, art, collapsible = false, count, customHeader, compactHeader, gap = 16, scrollTarget }: Props) {
  const insets = useSafeAreaInsets(); const nav = useNavigation(); const store = useData(); const [footerHeight, setFooterHeight] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null); const follow = useRef(true);
  const reduced = useReducedMotion(); const lastScrollRequest = useRef(nav.scrollRequest);
  const [compact, setCompact] = useState(collapsible && nav.scrollOffset > 90); const { setNavHidden } = useUI(); const hasFooter = !!footer;
  const initialOffset = useMemo(() => ({ x: 0, y: nav.scrollOffset }), [nav.scrollOffset]);
  useEffect(() => { setNavHidden(hasFooter); return () => setNavHidden(false); }, [hasFooter, setNavHidden]);
  useToastAnchor(footer ? footerHeight : insets.bottom + (noNav ? 0 : 66));
  useEffect(() => { scroll.current?.scrollTo({ y: initialOffset.y, animated: false }); }, [nav.route, initialOffset]);
  useEffect(() => {
    if (lastScrollRequest.current === nav.scrollRequest) return;
    lastScrollRequest.current = nav.scrollRequest;
    scroll.current?.scrollTo({ y: 0, animated: reduced === false });
  }, [nav.scrollRequest, reduced]);
  useEffect(() => { if (scrollTarget) scroll.current?.scrollTo({ y: scrollTarget.y, animated: reduced === false }); }, [scrollTarget, reduced]);
  const header = title && <View style={{ flexDirection: 'row', alignItems: 'center', gap: art ? 12 : 8, minHeight: art ? 52 : 48 }}>{back && <IconButton name="back" label="back" size={20} onPress={nav.back} style={chat ? { minWidth: 40, minHeight: 40 } : undefined} />}{art}<Pressable disabled={!onTitlePress} accessibilityRole={onTitlePress ? 'button' : undefined} accessibilityLabel={onTitlePress ? `${title}, choose shelf` : undefined} onPress={onTitlePress} style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}><Text accessibilityRole="header" size={chat ? 16 : back ? 24 : 26} weight="semibold">{title}</Text>{titleChevron && <Icon name="down" size={15} color={colors.muted} />}{count !== undefined && <Text mono muted size={13}>{count}</Text>}</View>{subtitle && <Text mono muted size={chat ? 11.5 : 12}>{subtitle}</Text>}</Pressable>{action}</View>;
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.ground }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    {fixedHeader && <View style={{ paddingTop: insets.top + 8, paddingHorizontal: chat ? 12 : 20 }}>{header}</View>}
    {/* Android changes the indicator alpha during a pull, so keep it offscreen too. */}
    <ScrollView contentOffset={initialOffset} showsVerticalScrollIndicator={false} ref={scroll} accessibilityRole={chat ? 'log' : undefined} style={{ flex: 1 }} scrollEventThrottle={16} onScroll={event => { if (!chat) nav.saveScroll(event.nativeEvent.contentOffset.y); if (collapsible) setCompact(event.nativeEvent.contentOffset.y > 90); if (chat) { const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent; follow.current = contentOffset.y + layoutMeasurement.height >= contentSize.height - 80; } }} onContentSizeChange={chat ? () => { if (follow.current) scroll.current?.scrollToEnd({ animated: false }); } : undefined} contentContainerStyle={{ paddingTop: fixedHeader ? 16 : insets.top + 12, paddingHorizontal: 20, paddingBottom: footer ? 16 : insets.bottom + (noNav ? 32 : 78), gap }} keyboardShouldPersistTaps="handled" refreshControl={chat ? undefined : <RefreshControl refreshing={false} onRefresh={store.retry} tintColor="transparent" colors={['transparent']} progressBackgroundColor="transparent" progressViewOffset={-1000} />}>
      {!fixedHeader && (customHeader ?? header)}{children}
    </ScrollView>
    {footer && <View onLayout={event => setFooterHeight(event.nativeEvent.layout.height)} style={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 8 }}>{footer}</View>}
    {compact && <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0, minHeight: 40, paddingHorizontal: compactHeader ? 20 : 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ground, borderBottomWidth: 1, borderColor: colors.line }}>{compactHeader ?? <><IconButton name="back" label="back" onPress={nav.back} /><Text size={16} weight="semibold" style={{ flex: 1 }}>{title}</Text>{action}</>}</View>}
  </KeyboardAvoidingView>;
}
