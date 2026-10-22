export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <path
        d="M84 12H20A8 8 0 0 0 12 20V100A8 8 0 0 0 20 108H100A8 8 0 0 0 108 100V36"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path d="M84 12H108V36" stroke="currentColor" strokeWidth="9" transform="translate(-56 50) rotate(45 108 12)" />
      <path d="M62 79H88" stroke="currentColor" strokeWidth="9" />
    </svg>
  );
}
