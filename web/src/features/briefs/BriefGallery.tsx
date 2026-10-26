import { useLayoutEffect, useRef, useState } from 'react';
import type { Attachment } from '@brief/core';
import { useStore } from '../../data/Store';
import { getRecord } from '../../data/persistence';
import { readPictureCrop, type PictureCrop } from '../../data/pictureCrop';
import { useUI } from '../../ui/UI';
import { useAttachmentURL } from './useAttachmentURL';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { CropDialog } from '../capture/CropDialog';
import { downloadAttachment } from './downloadAttachment';
function FullPicture({ files, start }: { files: Attachment[]; start: number }) {
  const store = useStore(),
    live = files.filter((file) => store.data.attachments.some((item) => item.id === file.id));
  if (!live.length) return <p className="mono muted">these pictures were removed</p>;
  return <PictureViewer files={live} start={Math.min(start, live.length - 1)} />;
}
function PictureViewer({ files, start }: { files: Attachment[]; start: number }) {
  const [index, setIndex] = useState(start),
    current = Math.min(index, files.length - 1),
    file = files[current],
    url = useAttachmentURL(file),
    store = useStore(),
    ui = useUI();
  return (
    <div
      className="picture-full-view"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setIndex((i) => Math.max(0, i - 1));
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setIndex((i) => Math.min(files.length - 1, i + 1));
        }
      }}
    >
      <span className="mono muted">
        {current + 1} / {files.length}
      </span>
      <img src={url || undefined} alt={file.name} />
      <div className="picture-view-controls">
        <button aria-label="previous picture" disabled={current === 0} onClick={() => setIndex(current - 1)}>
          <PrototypeIcon source="brief" name="chevl" />
        </button>
        <button aria-label="next picture" disabled={current === files.length - 1} onClick={() => setIndex(current + 1)}>
          <PrototypeIcon source="brief" name="chev" />
        </button>
        <button onClick={() => void downloadAttachment(file, store.userId, store.preview).catch(ui.report)}>
          download
        </button>
      </div>
    </div>
  );
}
export function BriefGallery({ files }: { files: Attachment[] }) {
  const store = useStore(),
    ui = useUI(),
    [selected, setSelected] = useState<string | null>(null),
    [crop, setCrop] = useState<{ file: File; initial?: PictureCrop; attachment: Attachment } | null>(null),
    latest = useRef(store),
    busy = useRef(false),
    current = Math.max(
      0,
      files.findIndex((file) => file.id === selected),
    ),
    file = files[current],
    url = useAttachmentURL(file);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const original = async () => {
    const key = 'brief-web:' + store.userId + ':file:' + file.id;
    const source = await getRecord<Blob>(key + ':original');
    const blob = source ?? (await getRecord<Blob>(key)) ?? (url ? await (await fetch(url)).blob() : null);
    if (!blob) throw new Error('picture not here');
    return {
      attachment: file,
      file: new File([blob], file.name, { type: blob.type || file.mime_type }),
      initial: source ? readPictureCrop(await getRecord(key + ':crop')) : undefined,
    };
  };
  const replace = async (cropped: File, coordinates: PictureCrop) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const target = crop?.attachment ?? file;
      if (!latest.current.data.attachments.some((item) => item.id === target.id))
        throw new Error('picture was removed');
      const source = crop?.file ?? (await original()).file;
      const created = await store.saveWithFiles(
        [{ table: 'attachments', verb: 'delete', row: { id: target.id } }],
        [{ file: cropped, original: source, crop: coordinates, parent: { brief_id: target.brief_id! } }],
      );
      ui.toast(
        'picture cropped',
        () =>
          void store
            .transact([
              { table: 'attachments', verb: 'upsert', row: target },
              ...created.map((attachment) => ({
                table: 'attachments' as const,
                verb: 'delete' as const,
                row: { id: attachment.id },
              })),
            ])
            .catch(ui.report),
      );
    } finally {
      busy.current = false;
    }
  };
  const first = async () => {
    const settings = store.data.user_settings[0],
      raw = settings?.preferences.webBriefPictureOrder,
      orders = raw && typeof raw === 'object' ? (raw as Record<string, string[]>) : {};
    await store.mutate(
      'user_settings',
      settings ? 'update' : 'upsert',
      {
        user_id: store.userId,
        preferences: {
          ...settings?.preferences,
          webBriefPictureOrder: {
            ...orders,
            [file.brief_id!]: [file.id, ...files.filter((f) => f.id !== file.id).map((f) => f.id)],
          },
        },
      },
      'user_id',
    );
    setSelected(file.id);
    ui.toast('first picture');
  };
  return (
    <div
      className="brief-gallery"
      onKeyDown={(event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        setSelected(files[Math.max(0, Math.min(files.length - 1, current + (event.key === 'ArrowLeft' ? -1 : 1)))].id);
      }}
    >
      <button
        className="cover-picture"
        aria-label={'view ' + file.name}
        onClick={() => ui.dialog({ title: file.name, wide: true, body: <FullPicture files={files} start={current} /> })}
      >
        {url ? <img src={url} alt={file.name} /> : <span className="mono muted">{file.name}</span>}
      </button>
      {files.length > 1 && (
        <>
          <button
            className="picture-arrow previous"
            aria-label="previous picture"
            disabled={current === 0}
            onClick={() => setSelected(files[current - 1].id)}
          >
            <PrototypeIcon source="brief" name="chevl" />
          </button>
          <button
            className="picture-arrow next"
            aria-label="next picture"
            disabled={current === files.length - 1}
            onClick={() => setSelected(files[current + 1].id)}
          >
            <PrototypeIcon source="brief" name="chev" />
          </button>
          <span className="cover-count">
            {current + 1} / {files.length}
          </span>
          <div className="cover-dots">
            {files.map((item, i) => (
              <button
                key={item.id}
                aria-label={'picture ' + (i + 1)}
                aria-current={i === current}
                onClick={() => setSelected(item.id)}
              />
            ))}
          </div>
        </>
      )}
      <div className="cover-tools">
        <button onClick={() => void original().then(setCrop).catch(ui.report)}>
          <PrototypeIcon source="brief" name="crop" size={14} />
          crop
        </button>
        <button onClick={() => void first().catch(ui.report)}>
          <PrototypeIcon source="brief" name="arrow" size={14} />
          first
        </button>
        <button
          onClick={() =>
            void store
              .defer([{ table: 'attachments', verb: 'delete', row: { id: file.id } }])
              .then((undo) => ui.toast('picture removed', undo))
              .catch(ui.report)
          }
        >
          <PrototypeIcon source="brief" name="bin" size={14} />
          remove
        </button>
      </div>
      {crop && <CropDialog file={crop.file} initial={crop.initial} close={() => setCrop(null)} onUse={replace} />}
    </div>
  );
}
