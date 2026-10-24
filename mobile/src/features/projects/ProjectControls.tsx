import { useRef, useState, type ComponentRef } from 'react';
import { Animated, Modal, Pressable, View, useWindowDimensions, type LayoutRectangle } from 'react-native';
import { colors } from '../../design/tokens';
import { kinds, type Project } from '../../lib/model';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { Chip } from '../../ui/Chip';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { ProjectGlyph } from './ProjectGlyph';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { emptyProjectFilters, projectStateOptions, type ProjectFilters } from './projectView';

export function ProjectControls({ view, setView, filters, setFilters, count }: { view: Project['view']; setView: (view: Project['view']) => void; filters: ProjectFilters; setFilters: (filters: ProjectFilters) => void; count: number }) {
  const dimensions = useWindowDimensions();
  const button = useRef<ComponentRef<typeof View>>(null); const reduced = useReducedMotion();
  const [menu, setMenu] = useState(false); const [sheet, setSheet] = useState(false);
  const [anchor, setAnchor] = useState<LayoutRectangle>(); const [fade] = useState(() => new Animated.Value(0));
  const active = [...filters.kinds.map(value => ({ key: 'kinds' as const, value, label: value })), ...filters.states.map(value => ({ key: 'states' as const, value, label: projectStateOptions.find(s => s.value === value)!.label })), ...filters.agents.map(value => ({ key: 'agents' as const, value, label: value }))];
  const toggle = <K extends keyof ProjectFilters>(key: K, value: ProjectFilters[K][number]) => {
    const old = filters[key] as string[];
    setFilters({ ...filters, [key]: old.includes(value) ? old.filter(item => item !== value) : [...old, value] });
  };
  return <>
    <View style={{ minHeight: 36, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <View ref={button} collapsable={false}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${view} view, opens view menu`} accessibilityState={{ expanded: menu }} onPress={() => { button.current?.measureInWindow((x, y, width, height) => { setAnchor({ x, y, width, height }); setMenu(true); }); fade.setValue(0); Animated.timing(fade, { toValue: 1, duration: reduced ? 0 : 160, useNativeDriver: false }).start(); }} style={{ minHeight: 36, paddingLeft: 11, paddingRight: 8, borderRadius: 99, borderWidth: 1, borderColor: menu ? '#A3E63573' : colors.edge, backgroundColor: menu ? colors.selected : colors.plate, flexDirection: 'row', alignItems: 'center', gap: 5 }}><ProjectGlyph name={view} color={colors.text} /><Text size={14}>{view}</Text><Icon name="down" size={14} color={colors.muted} /></Pressable>
      </View>
      <View style={{ flex: 1, minWidth: 80, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{active.map(item => <Pressable key={`${item.key}:${item.value}`} accessibilityRole="button" accessibilityLabel={`remove ${item.label} filter`} onPress={() => toggle(item.key, item.value)} style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.edge, borderRadius: 99, backgroundColor: colors.plate }}><Text size={13} color={colors.secondary}>{item.label}</Text><Icon name="close" size={13} /></Pressable>)}</View>
      <Pressable accessibilityRole="button" accessibilityLabel={`filter briefs, ${active.length} filters on`} onPress={() => setSheet(true)} style={{ width: 36, height: 36, borderRadius: 99, borderWidth: 1, borderColor: active.length ? '#A3E63573' : colors.edge, backgroundColor: active.length ? colors.selected : colors.plate, alignItems: 'center', justifyContent: 'center' }}><Icon name="filter" size={16} />{!!active.length && <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 99, backgroundColor: colors.live, justifyContent: 'center', alignItems: 'center' }}><Text mono size={11} weight="semibold" color={colors.ground}>{active.length}</Text></View>}</Pressable>
    </View>
    {menu && <Modal transparent animationType="none" onRequestClose={() => setMenu(false)}><Pressable accessibilityRole="button" accessibilityLabel="close view menu" onPress={() => setMenu(false)} style={{ flex: 1 }} /><Animated.View accessibilityViewIsModal style={{ position: 'absolute', top: Math.max(20, Math.min((anchor?.y ?? 200) + (anchor?.height ?? 36) + 8, dimensions.height - 230)), left: Math.max(20, Math.min(anchor?.x ?? 20, dimensions.width - 256)), width: 236, padding: 6, gap: 2, borderRadius: 20, borderWidth: 1, borderColor: colors.edge, backgroundColor: colors.plate, opacity: fade, boxShadow: '0 18px 40px #00000080' }}>{(['state', 'kind', 'days'] as const).map(value => <Pressable key={value} accessibilityRole="menuitem" accessibilityState={{ selected: value === view }} onPress={() => { setView(value); setMenu(false); }} style={{ minHeight: 46, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: value === view ? colors.selected : 'transparent', borderWidth: 1.5, borderColor: value === view ? '#A3E63573' : 'transparent' }}><ProjectGlyph name={value} /><Text size={16} style={{ flex: 1 }}>{value}</Text>{value === view && <Icon name="check" size={18} color={colors.live} />}</Pressable>)}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderTopWidth: 1, borderColor: colors.edge, marginTop: 4 }}><Icon name="desk" size={14} color={colors.quiet} /><Text mono size={11.5} color={colors.quiet} style={{ flex: 1 }}>board lives on web and desktop</Text></View></Animated.View></Modal>}
    {sheet && <Sheet title="filter" heading={<Text mono muted size={13} style={{ marginBottom: 6 }}>filter</Text>} onClose={() => setSheet(false)}><Text mono muted size={12}>kinds</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{kinds.map(kind => <Chip key={kind} kind={kind} label={kind} selected={filters.kinds.includes(kind)} onPress={() => toggle('kinds', kind)} />)}</View><Text mono muted size={12}>states</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{projectStateOptions.map(state => <Chip key={state.value} label={state.label} selected={filters.states.includes(state.value)} onPress={() => toggle('states', state.value)} />)}</View><Text mono muted size={12}>agents</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{['claude', 'codex', 'antigravity'].map(agent => <Chip key={agent} label={agent} selected={filters.agents.includes(agent)} onPress={() => toggle('agents', agent)} />)}</View><View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}><Button label="clear" onPress={() => setFilters(emptyProjectFilters)} style={{ flex: 1 }} /><Button label={`show ${count}`} tone="live" onPress={() => setSheet(false)} style={{ flex: 2 }} /></View></Sheet>}
  </>;
}
