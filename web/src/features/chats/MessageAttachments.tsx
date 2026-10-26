import type { Attachment, Message } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { KindGlyph } from '../../ui/Icon';
import { useAttachmentURL } from '../briefs/useAttachmentURL';
import { downloadAttachment } from '../briefs/downloadAttachment';
export function SentFile({ file }: { file: Attachment }) {
  const url = useAttachmentURL(file),
    store = useStore(),
    ui = useUI();
  return (
    <button
      className="sent-file"
      onClick={() =>
        file.mime_type.startsWith('image/')
          ? ui.dialog({
              title: file.name,
              wide: true,
              body: <img className="note-full" src={url || undefined} alt={file.name} />,
            })
          : void downloadAttachment(file, store.userId, store.preview).catch(ui.report)
      }
    >
      {file.mime_type.startsWith('image/') && url ? <img src={url} alt={file.name} /> : file.name}
    </button>
  );
}
export function MessageAttachments({ message }: { message: Message }) {
  const store = useStore(),
    nav = useNavigation(),
    ids = Array.isArray(message.payload.attachment_ids) ? message.payload.attachment_ids : [],
    briefIds = Array.isArray(message.payload.brief_ids) ? message.payload.brief_ids : [],
    files = store.data.attachments.filter((file) => file.chat_id === message.chat_id && ids.includes(file.id)),
    briefs = store.data.briefs.filter((brief) => briefIds.includes(brief.id));
  return (
    <>
      {!!briefs.length && (
        <div className="sent-briefs">
          {briefs.map((brief) => (
            <button key={brief.id} onClick={() => nav.open('/brief/' + brief.id, brief.text, { beside: true })}>
              <KindGlyph kind={brief.kind} />
              {brief.text}
            </button>
          ))}
        </div>
      )}
      {!!files.length && (
        <div className="sent-attachments">
          {files.map((file) => (
            <SentFile key={file.id} file={file} />
          ))}
        </div>
      )}
    </>
  );
}
