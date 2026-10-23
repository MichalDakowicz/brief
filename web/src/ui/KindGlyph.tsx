export function KindGlyph({ kind }: { kind: string }) {
  const paths: Record<string, string> = {
    glitch: 'M4 8h5l2-5 3 14 2-8h4',
    removal: 'M5 12h14',
    idea: 'M9 17h6m-5 3h4M8 13a6 6 0 1 1 8 0l-1 3H9Z',
    question: 'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 4v1',
    research: 'm16 16 5 5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
    copy: 'M7 5h10M12 5v14m-4 0h8',
    design: 'm12 3 9 9-9 9-9-9Z',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind] ?? paths.idea} />
    </svg>
  );
}
