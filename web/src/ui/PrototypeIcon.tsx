export function PrototypeIcon({
  name,
  source = 'project',
  size = 18,
}: {
  name: string;
  source?: 'project' | 'capture' | 'brief' | 'inbox' | 'chat';
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <use href={`/ui-${source}.svg#i-${name}`} />
    </svg>
  );
}
