import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Button, IconButton } from '../../ui/Button';
import { useUI } from '../../ui/UI';
import {
  cropRatios,
  fullCrop as full,
  readPictureCrop,
  type CropBox as Box,
  type PictureCrop,
} from '../../data/pictureCrop';
import { cropPicture } from './cropPicture';
import { useDialogFocus } from '../../ui/useDialogFocus';
export function CropDialog({
  file,
  initial,
  close,
  onUse,
}: {
  file: File;
  initial?: PictureCrop;
  close: () => void;
  onUse: (file: File, crop: PictureCrop) => void | Promise<void>;
}) {
  const ui = useUI(),
    canvas = useRef<HTMLCanvasElement>(null),
    image = useRef<HTMLImageElement | null>(null),
    stage = useRef<HTMLDivElement>(null),
    saving = useRef(false),
    dialog = useRef<HTMLDivElement>(null),
    drag = useRef<{ startX: number; startY: number; box: Box; corner: string } | null>(null);
  const [restored] = useState(() => readPictureCrop(initial)),
    [rotation, setRotation] = useState(restored?.rotation ?? 0),
    [box, setBox] = useState<Box>(restored?.box ?? full),
    [size, setSize] = useState({ width: 1, height: 1 }),
    [ratio, setRatio] = useState<PictureCrop['ratio']>(restored?.ratio ?? 'free'),
    [loaded, setLoaded] = useState(false),
    [busy, setBusy] = useState(false);
  const loadFailed = useEffectEvent(() => ui.toast('the picture could not be opened', undefined, true));
  useDialogFocus(dialog);
  useEffect(() => {
    let active = true;
    const url = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      if (!active) return;
      image.current = img;
      setSize({ width: img.naturalWidth, height: img.naturalHeight });
      setLoaded(true);
    };
    img.onerror = () => {
      if (active) loadFailed();
    };
    img.src = url;
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  useEffect(() => {
    const img = image.current,
      c = canvas.current;
    if (!img || !c) return;
    const turn = rotation % 180 !== 0;
    c.width = turn ? img.naturalHeight : img.naturalWidth;
    c.height = turn ? img.naturalWidth : img.naturalHeight;
    const context = c.getContext('2d')!;
    context.translate(c.width / 2, c.height / 2);
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  }, [size, rotation]);
  const save = async () => {
    const source = canvas.current;
    if (!source || !loaded || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const cropped = await cropPicture(source, file, box);
      await onUse(cropped, { box: { ...box }, rotation, ratio });
      close();
    } catch (error) {
      ui.report(error);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const pickRatio = (value: PictureCrop['ratio']) => {
    setRatio(value);
    if (value === 'free') {
      setBox(full);
      return;
    }
    const [w, h] = value === 'square' ? [1, 1] : value.split(':').map(Number),
      c = canvas.current;
    if (!c) return;
    const r = w / h / (c.width / c.height),
      width = Math.min(1, r),
      height = width / r;
    setBox({ x: (1 - width) / 2, y: (1 - height) / 2, width, height });
  };
  const start = (e: PointerEvent, corner = 'move') => {
    e.preventDefault();
    e.stopPropagation();
    stage.current?.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startY: e.clientY, box, corner };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current,
      r = stage.current?.getBoundingClientRect();
    if (!d || !r) return;
    const dx = (e.clientX - d.startX) / r.width,
      dy = (e.clientY - d.startY) / r.height;
    if (d.corner === 'move') {
      setBox({
        ...d.box,
        x: Math.max(0, Math.min(1 - d.box.width, d.box.x + dx)),
        y: Math.max(0, Math.min(1 - d.box.height, d.box.y + dy)),
      });
      return;
    }
    let x = d.box.x,
      y = d.box.y,
      right = x + d.box.width,
      bottom = y + d.box.height;
    if (d.corner.includes('w')) x = Math.max(0, Math.min(right - 0.04, x + dx));
    if (d.corner.includes('e')) right = Math.max(x + 0.04, Math.min(1, right + dx));
    if (d.corner.includes('n')) y = Math.max(0, Math.min(bottom - 0.04, y + dy));
    if (d.corner.includes('s')) bottom = Math.max(y + 0.04, Math.min(1, bottom + dy));
    if (ratio !== 'free' || e.shiftKey) {
      const aspect = d.box.width / d.box.height;
      bottom = y + (right - x) / aspect;
      if (bottom > 1) {
        bottom = 1;
        right = x + (1 - y) * aspect;
      }
    }
    setBox({ x, y, width: right - x, height: bottom - y });
  };
  return createPortal(
    <div className="backdrop crop-backdrop">
      <div
        className="dialog crop-dialog"
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="crop the picture"
        data-nested-dialog
        onKeyDownCapture={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            close();
          }
          if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button')) {
            e.preventDefault();
            void save();
          }
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            const step = e.shiftKey ? 0.02 : 0.002;
            setBox((b) => ({
              ...b,
              x: Math.max(
                0,
                Math.min(1 - b.width, b.x + (e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0)),
              ),
              y: Math.max(
                0,
                Math.min(1 - b.height, b.y + (e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0)),
              ),
            }));
          }
        }}
      >
        <header>
          <div>
            <h2>crop the picture</h2>
            <p className="mono muted">
              {file.name} · {size.width} × {size.height}
            </p>
          </div>
          <IconButton name="close" label="keep the original picture" onClick={close} />
        </header>
        <div
          className="crop-stage"
          style={{
            width: Math.min(552, 420 * (rotation % 180 ? size.height / size.width : size.width / size.height)),
            maxWidth: '100%',
            marginInline: 'auto',
          }}
          ref={stage}
          onPointerMove={move}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <canvas ref={canvas} />
          <div
            className="crop-selection"
            tabIndex={0}
            aria-label="crop region, arrow keys nudge"
            style={{
              left: box.x * 100 + '%',
              top: box.y * 100 + '%',
              width: box.width * 100 + '%',
              height: box.height * 100 + '%',
            }}
            onPointerDown={(e) => start(e)}
          >
            <i />
            <i />
            <i />
            <i />
            {['nw', 'ne', 'sw', 'se'].map((corner) => (
              <button
                key={corner}
                className={'crop-corner ' + corner}
                aria-label={'resize ' + corner + ' corner'}
                onPointerDown={(e) => start(e, corner)}
              />
            ))}
          </div>
        </div>
        <div className="row spread crop-options">
          <div className="chips">
            {cropRatios.map((r) => (
              <button key={r} className={'chip small ' + (r === ratio ? 'picked' : '')} onClick={() => pickRatio(r)}>
                {r}
              </button>
            ))}
          </div>
          <div className="row">
            <IconButton
              name="previous"
              label="turn picture left"
              onClick={() => {
                setRotation((n) => (n + 270) % 360);
                setBox(full);
                setRatio('free');
              }}
            />
            <IconButton
              name="next"
              label="turn picture right"
              onClick={() => {
                setRotation((n) => (n + 90) % 360);
                setBox(full);
                setRatio('free');
              }}
            />
          </div>
        </div>
        <p className="mono muted">drag the corners or the frame · arrows nudge it · shift keeps the shape</p>
        <div className="dialog-actions">
          <Button onClick={close}>
            skip <kbd>esc</kbd>
          </Button>
          <Button tone="live" disabled={busy || !loaded} onClick={() => void save()}>
            use it <kbd>enter</kbd>
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
