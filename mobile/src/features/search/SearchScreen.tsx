import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useData } from '../data/DataProvider';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Field } from '../../ui/Field';
import { Chip } from '../../ui/Chip';
import { BriefRow } from '../briefs/BriefRow';
import { useBriefActions } from '../briefs/useBriefActions';
import { kinds, type Kind, type State } from '../../lib/model';
import { useDraft } from '../data/useDraft';

export function SearchScreen({ projectId }: { projectId?: string }) {
  const { data } = useData(); const actions = useBriefActions(); const [draft, setDraft] = useDraft(`search:${projectId ?? 'all'}`, { query: '' }); const query = draft.query; const setQuery = (query: string) => setDraft({ query }); const [scope, setScope] = useState(projectId); const [kind, setKind] = useState<Kind>(); const [state, setState] = useState<State>();
  const hits = useMemo(() => {
    const search = query.trim().toLocaleLowerCase(); if (!search) return [];
    return data.briefs.filter(b => (!scope || b.project_id === scope) && (!kind || b.kind === kind) && (!state || b.state === state) && [b.text, ...data.brief_lines.filter(l => l.brief_id === b.id).map(l => l.text), ...data.brief_docs.filter(d => d.brief_id === b.id).flatMap(d => [d.ref, d.label ?? ''])].some(t => t.toLocaleLowerCase().includes(search)));
  }, [query, data, scope, kind, state]);
  const project = data.projects.find(p => p.id === scope);
  return <Page title="search" back><Field accessibilityLabel="search everything" placeholder="search" value={query} onChangeText={setQuery} autoFocus /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{project && <Chip label={`in ${project.name} ×`} selected onPress={() => setScope(undefined)} />}{kinds.map(k => <Chip key={k} label={k} kind={k} selected={k === kind} onPress={() => setKind(k === kind ? undefined : k)} />)}</View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(['open','doing','blocked','done','parked'] as const).map(s => <Chip key={s} label={s} selected={s === state} onPress={() => setState(s === state ? undefined : s)} />)}</View><Text mono muted size={12} accessibilityLiveRegion="polite">{hits.length} matches · archived included</Text>{hits.map(b => <View key={b.id}><BriefRow brief={b} onMenu={() => actions.menu(b)} />{data.brief_lines.filter(l => l.brief_id === b.id && l.text.toLowerCase().includes(query.toLowerCase())).map(l => <Text key={l.id} mono muted size={12} style={{ marginLeft: 40, paddingLeft: 8, borderLeftWidth: 1.5 }}>line · {l.text}</Text>)}</View>)}{!!query && !hits.length && <Text muted>nothing matches “{query}”</Text>}</Page>;
}
