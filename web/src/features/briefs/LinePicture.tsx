import type { Attachment } from '@brief/core';
import { useUI } from '../../ui/UI';
import { useAttachmentURL } from './useAttachmentURL';

export function LinePicture({ file }: { file: Attachment }) {
  const url = useAttachmentURL(file),
    ui = useUI();
  return (
    <button
      className="note-picture"
      aria-label={'view ' + file.name}
      onClick={() =>
        ui.dialog({
          title: file.name,
          wide: true,
          body: <img className="note-full" src={url || undefined} alt={file.name} />,
        })
      }
    >
      {url ? <img src={url} alt={file.name} /> : <span>{file.name}</span>}
    </button>
  );
}
