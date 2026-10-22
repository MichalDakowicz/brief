type Positioned = { id: string; position: number };
export function orderBefore<T extends Positioned>(rows: T[], moved: string[], before: string | null) {
  const ordered = [...rows].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  const moving = ordered.filter((row) => moved.includes(row.id));
  if (!moving.length || (before !== null && moved.includes(before))) return [];
  const rest = ordered.filter((row) => !moved.includes(row.id));
  const index = before === null ? rest.length : rest.findIndex((row) => row.id === before);
  if (index < 0) return [];
  rest.splice(index, 0, ...moving);
  return rest.flatMap((row, position) => (row.position === position ? [] : [{ id: row.id, position }]));
}
export function orderStep<T extends Positioned>(rows: T[], id: string, delta: -1 | 1) {
  const ordered = [...rows].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  const index = ordered.findIndex((row) => row.id === id),
    target = index + delta;
  if (index < 0 || target < 0 || target >= ordered.length) return [];
  return orderBefore(ordered, [id], delta < 0 ? ordered[target].id : (ordered[target + 1]?.id ?? null));
}
