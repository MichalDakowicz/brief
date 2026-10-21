import { View } from 'react-native';
import { useState } from 'react';
import { useData } from '../data/DataProvider';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { useUI } from '../../ui/UIProvider';
import { kinds, type Kind } from '../../lib/model';

export function FilingChips({ projectIds, kind, onProjects, onKind, onlyProjects = false }: { projectIds: string[]; kind?: Kind; onProjects: (ids: string[]) => void; onKind?: (kind: Kind) => void; onlyProjects?: boolean }) {
  const { data } = useData(); const ui = useUI(); const [shelfId, setShelfId] = useState<string | null>(null);
  const shelf = data.shelves.find(s => s.id === shelfId) ?? data.shelves[0];
  const projects = data.projects.filter(p => p.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  return <View style={{ gap: 14 }}><View style={{ gap: 9 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text mono muted size={13}>file it</Text><Text mono size={13} onPress={() => ui.menu('shelves', data.shelves.map(s => ({ label: s.name, action: () => setShelfId(s.id) })))}>{shelf?.name ?? 'shelves'} ›</Text></View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}><Chip label="to brief" icon="dump" selected={!projectIds.length} onPress={() => onProjects([])} />{projects.map(p => <Chip key={p.id} label={p.name} icon="projects" color={p.color} selected={projectIds.includes(p.id)} onPress={() => onProjects(projectIds.includes(p.id) ? [] : [p.id])} onLongPress={() => onProjects(projectIds.includes(p.id) ? projectIds.filter(id => id !== p.id) : [...projectIds, p.id])} />)}</View></View>{!onlyProjects && <View style={{ gap: 9 }}><Text mono muted size={13}>kind it</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(data.user_settings[0]?.kind_order ?? [...kinds]).map(k => <Chip key={k} label={k} kind={k} selected={kind === k} onPress={() => onKind?.(k)} />)}</View></View>}</View>;
}
