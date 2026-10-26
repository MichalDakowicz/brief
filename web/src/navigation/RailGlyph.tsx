const paths: Record<string, string[]> = {
  plus: ['M12 5v14M5 12h14'],
  dump: ['M3 13h5l1.5 2h5L16 13h5v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M12 3v8M8.5 7.5L12 11l3.5-3.5'],
  projects: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  inbox: [
    'M3 13l2.2-6.6A2 2 0 0 1 7.1 5h9.8a2 2 0 0 1 1.9 1.4L21 13v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    'M3 13h5l1.5 2h5L16 13h5',
  ],
  chats: ['M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z'],
  desk: ['M9 20h6M12 16v4'],
  search: ['M16 16l4.5 4.5'],
  sortdown: ['M4 6h9M4 12h6M4 18h3', 'M18 5v14M14.5 15.5L18 19l3.5-3.5'],
  sortup: ['M4 6h3M4 12h6M4 18h9', 'M18 19V5M14.5 8.5L18 5l3.5 3.5'],
  sortkind: ['M14 7.5h6M14 16.5h6'],
};
export function RailGlyph({ name, size = 20 }: { name: string; size?: number }) {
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
      {paths[name]?.map((d, i) => (
        <path key={i} d={d} />
      ))}
      {name === 'search' && <circle cx="11" cy="11" r="6.5" />}
      {name === 'desk' && <rect x="3" y="4" width="18" height="12" rx="2.5" />}
      {name === 'sortkind' && (
        <>
          <rect x="4" y="4.5" width="6" height="6" rx="1.6" />
          <rect x="4" y="13.5" width="6" height="6" rx="1.6" />
        </>
      )}
    </svg>
  );
}
