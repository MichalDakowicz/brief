import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { ShelfCell } from './ShelfCell';
import { FolderLoop } from './FolderLoop';
import { foldedFrame, shelfLayout, type ShelfEntry } from './shelfLayout';

export function ShelfGrid({ entries, open, width, columns }: { entries: (ShelfEntry & { node: ReactNode; folder?: boolean })[]; open: string[]; width: number; columns: number }) {
  const reduced = useReducedMotion() !== false;
  const [heights, setHeights] = useState<Record<string, number>>({});
  const { frames, height } = shelfLayout(entries, open, width, columns, heights);
  return <View style={{ height }}>
    {entries.filter(item => item.folder).map(folder => <FolderLoop key={folder.id} open={open.includes(folder.id)} delay={120 + entries.filter(item => item.folderId === folder.id).length * 70} width={width * columns + 12 * (columns - 1)} height={height} cells={[frames[folder.id], ...entries.filter(item => item.folderId === folder.id).map(item => frames[item.id])].filter(frame => !!frame)} />)}
    {entries.map(item => {
      const folder = item.folderId ? frames[item.folderId] : undefined;
      const origin = folder ? foldedFrame(folder, item.order ?? 0) : undefined;
      const frame = frames[item.id] ?? { ...origin!, width, height: heights[item.id] ?? width + 58 };
      return <ShelfCell key={item.id} frame={frame} origin={origin} folder={item.folder} order={item.order} visible={!item.folderId || open.includes(item.folderId)} reduced={reduced} measure={value => setHeights(old => Math.abs((old[item.id] ?? 0) - value) < .5 ? old : { ...old, [item.id]: value })}>{item.node}</ShelfCell>;
    })}
  </View>;
}
