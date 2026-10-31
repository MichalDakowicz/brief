import { PrototypeIcon } from './PrototypeIcon';
export function KindGlyph({ kind }: { kind: string }) {
  return (
    <PrototypeIcon
      source="capture"
      name={
        'k-' + (['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'].includes(kind) ? kind : 'idea')
      }
      size={20}
    />
  );
}
