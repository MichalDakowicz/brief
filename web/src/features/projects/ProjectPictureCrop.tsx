import { useRef, useState } from 'react';
import { useUI } from '../../ui/UI';
import type { ProjectArtwork } from './ProjectArtwork';
export function ProjectPictureCrop({
  source,
  name,
  pick,
  initial,
}: {
  source: string;
  name: string;
  pick: (art: ProjectArtwork) => void;
  initial?: ProjectArtwork['crop'];
}) {
  const ui = useUI(),
    image = useRef<HTMLImageElement>(null),
    drag = useRef<{ x: number; y: number; box: { x: number; y: number; size: number }; resize: boolean } | null>(null);
  const [box, setBox] = useState({ x: 0, y: 0, size: 100 }),
    [imageWidth, setImageWidth] = useState(100);
  const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));
  const usePicture = () => {
    const img = image.current;
    if (!img) return;
    const scale = img.naturalWidth / img.clientWidth,
      canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(1024, Math.round(box.size * scale));
    canvas
      .getContext('2d')!
      .drawImage(
        img,
        box.x * scale,
        box.y * scale,
        box.size * scale,
        box.size * scale,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    pick({
      kind: 'picture',
      source: canvas.toDataURL('image/jpeg', 0.9),
      original: source,
      name,
      crop: { x: box.x * scale, y: box.y * scale, size: box.size * scale },
    });
    ui.close();
  };
  return (
    <div className="project-picture-crop">
      <div className="project-crop-wrap">
        <img
          ref={image}
          src={source}
          alt="Picture to crop"
          onLoad={(e) => {
            const img = e.currentTarget,
              size = Math.min(img.clientWidth, img.clientHeight) * 0.8;
            setImageWidth(img.clientWidth);
            const scale = img.naturalWidth / img.clientWidth;
            setBox(
              initial
                ? { x: initial.x / scale, y: initial.y / scale, size: initial.size / scale }
                : { x: (img.clientWidth - size) / 2, y: (img.clientHeight - size) / 2, size },
            );
          }}
        />
        <div
          className="project-crop-frame"
          tabIndex={0}
          role="slider"
          aria-label="Square crop frame"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round((box.size / imageWidth) * 100)}
          style={{ left: box.x, top: box.y, width: box.size, height: box.size }}
          onKeyDown={(e) => {
            if (!e.key.startsWith('Arrow')) return;
            e.preventDefault();
            const img = image.current!;
            setBox((b) => ({
              ...b,
              x: clamp(b.x + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0), img.clientWidth - b.size),
              y: clamp(b.y + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0), img.clientHeight - b.size),
            }));
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              box,
              resize: (e.target as HTMLElement).hasAttribute('data-resize'),
            };
          }}
          onPointerMove={(e) => {
            const start = drag.current,
              img = image.current;
            if (!start || !img) return;
            const dx = e.clientX - start.x,
              dy = e.clientY - start.y;
            if (start.resize)
              setBox({
                ...start.box,
                size: Math.max(
                  10,
                  Math.min(
                    img.clientWidth - start.box.x,
                    img.clientHeight - start.box.y,
                    start.box.size + Math.max(dx, dy),
                  ),
                ),
              });
            else
              setBox({
                ...start.box,
                x: clamp(start.box.x + dx, img.clientWidth - start.box.size),
                y: clamp(start.box.y + dy, img.clientHeight - start.box.size),
              });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <i data-resize />
        </div>
      </div>
      <span className="field-label">drag the frame or its corner · arrows nudge it</span>
      <footer>
        <button onClick={() => ui.close()}>cancel</button>
        <button className="primary" onClick={usePicture}>
          use it
        </button>
      </footer>
    </div>
  );
}
