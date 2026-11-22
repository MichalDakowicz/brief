import { CaptureKindChoices, guessedKindLabel } from '@brief/ui';
import { PanResponder, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useData } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import { ShelfPicker } from '../projects/ShelfPicker';
import { ProjectEditor } from '../projects/ProjectEditor';
import { kinds, type Kind } from '../../lib/model';
import { ProjectMark } from '../projects/ProjectMark';

type Props = { projectIds: string[]; kind?: Kind; onProjects: (ids: string[]) => void; onKind?: (kind: Kind) => void; onlyProjects?: boolean; multiple?: boolean; guessed?: boolean; onShelfChange?: (id: string) => void };
export function FilingChips({ projectIds, kind, onProjects, onKind, onlyProjects = false, multiple = true, guessed = false, onShelfChange }: Props) {
  const { data } = useData(); const [saved, setSaved] = useDraft('filing-shelf', { id: '' }); const [multi, setMulti] = useState(false); const [picker, setPicker] = useState(false); const [create, setCreate] = useState(false);
  const shelves = [...data.shelves].sort((a, b) => a.position - b.position);
  const shelf = shelves.find(s => s.id === saved.id) ?? shelves[0];
  const projects = data.projects.filter(p => p.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  useEffect(() => { if (shelf) onShelfChange?.(shelf.id); }, [shelf, onShelfChange]);
  const select = (id: string, hold = false) => {
    if (hold && multiple) setMulti(true);
    onProjects((multi || hold) && multiple ? projectIds.includes(id) ? projectIds.filter(value => value !== id) : [...projectIds, id] : projectIds.includes(id) ? [] : [id]);
  };
  const swipe = PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5, onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) < 40 || shelves.length < 2) return; const next = (shelves.findIndex(s => s.id === shelf?.id) + (g.dx < 0 ? 1 : -1) + shelves.length) % shelves.length; setSaved({ id: shelves[next]!.id }); } });
  if (picker) return <ShelfPicker selected={shelf?.id} countProjects onSelect={id => setSaved({ id })} onClose={() => setPicker(false)} />;
  if (create) return <ProjectEditor shelfId={shelf?.id} onClose={() => setCreate(false)} onCreated={id => onProjects([id])} />;
  return <View style={{ gap: 14 }}><View accessibilityRole="group" accessibilityLabel="file it" style={{ gap: 9 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text mono muted size={13}>file it{projectIds.length > 1 ? ` ${projectIds.length}` : ''}</Text><Text mono size={13} accessibilityRole="button" onPress={() => setPicker(true)}>{shelf?.name ?? 'shelves'} ›</Text></View><View {...swipe.panHandlers} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}><Chip label="to brief" icon="inbox" selected={!projectIds.length} onPress={() => { setMulti(false); onProjects([]); }} />{projects.map(p => <Chip key={p.id} label={p.name} leading={<View style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: p.color, alignItems: 'center', justifyContent: 'center' }}><ProjectMark project={p} size={12} />{p.pinned && <View style={{ position: 'absolute', right: -4, top: -4 }}><Icon name="pin" size={8} /></View>}</View>} selected={projectIds.includes(p.id)} onPress={() => select(p.id)} onLongPress={multiple ? () => select(p.id, true) : undefined} />)}{!projects.length && <Chip label="new project" icon="plus" dashed onPress={() => setCreate(true)} />}</View></View>{!onlyProjects && <View accessibilityRole="group" accessibilityLabel="kind it" style={{ gap: 9 }}><Text mono muted size={13}>kind it</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}><CaptureKindChoices order={data.user_settings[0]?.kind_order ?? kinds} selected={kind} guessed={guessed} onChoose={value => onKind?.(value)} render={choice => <Chip label={choice.kind} kind={choice.kind} selected={choice.selected} detail={choice.guessed ? guessedKindLabel : undefined} onPress={choice.onPress} />} /></View></View>}</View>;
}
