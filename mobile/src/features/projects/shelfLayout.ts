export type ShelfEntry = { id: string; folderId?: string; order?: number };
export type ShelfFrame = { x: number; y: number; width: number; height: number };

export function shelfLayout(entries: ShelfEntry[], open: string[], width: number, columns: number, heights: Record<string, number>) {
  const visible = entries.filter(item => !item.folderId || open.includes(item.folderId));
  const frames: Record<string, ShelfFrame> = {};
  let y = 0;
  for (let start = 0; start < visible.length; start += columns) {
    const row = visible.slice(start, start + columns);
    const height = Math.max(...row.map(item => heights[item.id] ?? width + 58));
    row.forEach((item, index) => { frames[item.id] = { x: index * (width + 12), y, width, height: heights[item.id] ?? width + 58 }; });
    y += height + 18;
  }
  return { frames, height: Math.max(0, y - 18) };
}

export function foldedFrame(folder: ShelfFrame, order: number) {
  return { x: folder.x + folder.width * (.08 + Math.min(order, 2) * .14), y: folder.y + folder.width * .14 };
}
