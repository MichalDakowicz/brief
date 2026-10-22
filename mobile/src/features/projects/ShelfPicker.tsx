import { useState } from 'react';
import { Pressable, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData } from '../data/DataProvider';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Text } from '../../ui/Text';
import { IconButton } from '../../ui/IconButton';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UIProvider';
import type { Shelf } from '../../lib/model';
import { colors } from '../../design/tokens';

export function ShelfPicker({ selected, onSelect, onClose, countProjects = false }: { countProjects?: boolean; selected?: string; onSelect: (id: string) => void; onClose: () => void }) {
  const store = useData(); const ui = useUI();
  const [editing, setEditing] = useState<Shelf | 'new'>();
  const [name, setName] = useState(''); const [busy, setBusy] = useState(false);
  const count = (id: string) => {
    if (countProjects) return store.data.projects.filter(p => p.shelf_id === id).length;
    const ids = new Set(store.data.projects.filter(p => p.shelf_id === id).map(p => p.id));
    return store.data.briefs.filter(b => b.project_id && ids.has(b.project_id) && !b.archived).length;
  };
  const edit = (shelf: Shelf | 'new') => { setEditing(shelf); setName(shelf === 'new' ? '' : shelf.name); };
  const save = async () => {
    if (!editing || !name.trim() || busy) return;
    setBusy(true);
    try {
      const id = editing === 'new' ? Crypto.randomUUID() : editing.id;
      await store.mutate('shelves', editing === 'new' ? 'upsert' : 'update', { id, name: name.trim(), ...(editing === 'new' ? { position: store.data.shelves.length } : {}) });
      setEditing(undefined); onSelect(id); onClose(); ui.toast({ text: editing === 'new' ? 'shelf made' : 'shelf renamed' });
    } catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
    finally { setBusy(false); }
  };
  const drop = async (shelf: Shelf) => {
    setEditing(undefined); onClose();
    if (!await ui.confirm({ title: `drop ${shelf.name}?`, body: 'its projects go; their briefs move to the inbox. nothing in them is lost.', action: 'drop shelf' })) return;
    await store.defer([{ table: 'shelves', verb: 'delete', row: { id: shelf.id } }], 'shelf dropped');
  };
  return <Sheet title={editing ? editing === 'new' ? 'new shelf' : 'rename shelf' : 'shelves'} onClose={onClose}>
    {editing ? <>
      <Field accessibilityLabel="shelf name" placeholder="shelf name" value={name} onChangeText={setName} autoFocus onSubmitEditing={() => { void save(); }} />
      <Button label={editing === 'new' ? 'make it' : 'save'} tone="live" disabled={!name.trim()} busy={busy} onPress={() => { void save(); }} />
      {editing !== 'new' && <Button label="drop shelf" tone="rose" onPress={() => { void drop(editing); }} />}
      <Button label="back to shelves" onPress={() => setEditing(undefined)} />
    </> : <>
      {[...store.data.shelves].sort((a, b) => a.position - b.position).map(s => <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 50 }}>
        <Pressable accessibilityRole="button" aria-pressed={s.id === selected} accessibilityState={{ selected: s.id === selected }} accessibilityLabel={`${s.name}, ${count(s.id)} briefs`} onPress={() => { onSelect(s.id); onClose(); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
          <Text size={17} color={s.id === selected ? colors.live : colors.text} style={{ flex: 1 }}>{s.name}</Text><Text mono muted size={13}>{count(s.id)}</Text>
        </Pressable><IconButton name="edit" label={`edit shelf ${s.name}`} onPress={() => edit(s)} />
      </View>)}
      <Button label="new shelf" icon="plus" onPress={() => edit('new')} />
    </>}
  </Sheet>;
}
