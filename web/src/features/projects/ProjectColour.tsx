import { useEffect, useRef, useState, type CSSProperties } from 'react';
type HSV = { h: number; s: number; v: number };
function hsv(hex: string): HSV {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255),
    max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h =
    d === 0 ? 0 : max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : d / max, v: max };
}
function rgb({ h, s, v }: HSV) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return (
    '#' +
    [f(5), f(3), f(1)]
      .map((value) =>
        Math.round(value * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
      .toUpperCase()
  );
}
export function ProjectColour({ value, change }: { value: string; change: (color: string) => void }) {
  const [open, setOpen] = useState(false),
    [color, setColor] = useState<HSV>(() => hsv(value)),
    [hex, setHex] = useState(value),
    [left, setLeft] = useState(0),
    root = useRef<HTMLDivElement>(null),
    anchor = useRef<HTMLButtonElement>(null),
    input = useRef<HTMLInputElement>(null),
    dragging = useRef(false);
  const close = () => {
    setOpen(false);
    anchor.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const dismiss = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [open]);
  const pick = (next: HSV) => {
    setColor(next);
    const text = rgb(next);
    setHex(text);
    change(text);
  };
  return (
    <div className="project-colour-control" ref={root}>
      <button
        type="button"
        className="custom-project-colour"
        ref={anchor}
        aria-label="Custom colour"
        aria-expanded={open}
        onClick={() => {
          const rect = anchor.current!.getBoundingClientRect(),
            dialog = anchor.current!.closest('.dialog')!.getBoundingClientRect();
          setLeft(Math.min(0, dialog.right - rect.left - 270));
          setColor(hsv(value));
          setHex(value);
          setOpen(!open);
        }}
      >
        +
      </button>
      {open && (
        <div
          className="project-colour-picker"
          style={{ left }}
          data-nested-dialog
          onKeyDown={(e) => {
            if (e.key === 'Escape' || e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              close();
            }
          }}
        >
          <div
            className="project-colour-field"
            tabIndex={0}
            role="slider"
            aria-label="Colour saturation and brightness"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(color.s * 100)}
            aria-valuetext={`${Math.round(color.s * 100)}% saturation, ${Math.round(color.v * 100)}% brightness`}
            style={{ '--hue': `hsl(${color.h} 100% 50%)` } as CSSProperties}
            onPointerDown={(e) => {
              e.preventDefault();
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              const r = e.currentTarget.getBoundingClientRect();
              pick({
                ...color,
                s: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
                v: 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
              });
            }}
            onPointerMove={(e) => {
              if (!dragging.current) return;
              const r = e.currentTarget.getBoundingClientRect();
              pick({
                ...color,
                s: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
                v: 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
              });
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
            onKeyDown={(e) => {
              if (!e.key.startsWith('Arrow')) return;
              e.preventDefault();
              pick({
                ...color,
                s: Math.max(
                  0,
                  Math.min(1, color.s + (e.key === 'ArrowRight' ? 0.01 : e.key === 'ArrowLeft' ? -0.01 : 0)),
                ),
                v: Math.max(0, Math.min(1, color.v + (e.key === 'ArrowUp' ? 0.01 : e.key === 'ArrowDown' ? -0.01 : 0))),
              });
            }}
          >
            <i style={{ left: color.s * 100 + '%', top: (1 - color.v) * 100 + '%' }} />
          </div>
          <input
            className="project-colour-hue"
            type="range"
            min={0}
            max={360}
            value={color.h}
            aria-label="Hue"
            onChange={(e) => pick({ ...color, h: Number(e.target.value) })}
          />
          <div className="project-hex-row">
            <input
              ref={input}
              className="project-colour-hex"
              aria-label="Hex colour"
              spellCheck={false}
              value={hex}
              aria-invalid={!/^#[0-9a-f]{6}$/i.test(hex)}
              onChange={(e) => {
                const text = e.target.value;
                setHex(text);
                if (/^#[0-9a-f]{6}$/i.test(text)) {
                  setColor(hsv(text));
                  change(text.toUpperCase());
                }
              }}
            />
            <i style={{ background: value }} />
          </div>
          <span>yours</span>
        </div>
      )}
    </div>
  );
}
